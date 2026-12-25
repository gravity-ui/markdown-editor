import {useId, useRef, useState} from 'react';

import {
    type Directive,
    type DirectiveRegistry,
    parseDirective,
    sandboxedDirective,
} from '@gravity-ui/markdown-editor/wysiwyg/extensions';
import {Button, Flex, Text, TextArea, TextInput} from '@gravity-ui/uikit';

import {poll, rating, toggle} from './examples';

type Draft = {source: string; markdown: string; view: string};
type Registration = {directive: Directive; draft: Draft; remove: () => void};

const templates = {rating, toggle, poll};
const modules = {markdown: 'Markdown', view: 'View'} as const;
const emptyUrls = {markdown: '', view: ''};

export function Extensions({
    registry,
    insert,
}: {
    registry: DirectiveRegistry;
    insert: (directive: Directive) => void;
}) {
    const id = useId();
    const panel = useRef<HTMLDetailsElement>(null);
    const [draft, setDraft] = useState<Draft>(rating);
    const [installed, setInstalled] = useState<Registration[]>([]);
    const [urls, setUrls] = useState(emptyUrls);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const directive = parseDirective(draft.source);
    const current = installed.find((entry) => entry.directive.name === directive?.name);

    function edit(extension: Draft) {
        setDraft(extension);
        setUrls(emptyUrls);
        setError('');
    }

    function disconnect(entry: Registration) {
        entry.remove();
        setInstalled((list) => list.filter((item) => item !== entry));
    }

    async function connect() {
        if (!directive) return;
        setError('');
        setLoading(true);
        try {
            const [markdown, view] = await Promise.all([
                urls.markdown ? fetchBundle(urls.markdown) : draft.markdown,
                urls.view ? fetchBundle(urls.view) : draft.view,
            ]);
            const {name} = directive;
            const render = sandboxedDirective({title: name, markdown, view});
            if (current) disconnect(current);
            const remove = registry.register(name, render);
            const entry = {directive, draft: {...draft, markdown, view}, remove};
            setInstalled((list) => [...list, entry]);
        } catch (err) {
            setError(String(err));
        } finally {
            setLoading(false);
        }
    }

    return (
        <Flex direction="column" gap="spacing-3">
            <Flex gap="spacing-2" alignItems="center" wrap>
                <Text variant="subheader-2">Template</Text>
                {Object.entries(templates).map(([name, example]) => (
                    <Button
                        key={name}
                        selected={directive?.name === name}
                        onClick={() => edit(example)}
                    >
                        {name}
                    </Button>
                ))}
                <Button view="action" loading={loading} disabled={!directive} onClick={connect}>
                    {current ? 'Update' : 'Connect'} {directive?.name}
                </Button>
                <Text color="secondary">
                    {directive
                        ? `Initial syntax: ${directive.kind}.`
                        : 'Enter one complete directive.'}
                </Text>
            </Flex>
            <details ref={panel}>
                <summary>Edit extension code or load a bundle</summary>
                <Flex direction="column" gap="spacing-2" style={{marginTop: 12}}>
                    <Text color="secondary">
                        Choose a name in the initial Markdown. Use trusted, self-contained ES
                        modules. A bundle URL overrides the code in its column.
                    </Text>
                    <label htmlFor={id + '-source'}>Initial Markdown</label>
                    <TextArea
                        id={id + '-source'}
                        value={draft.source}
                        rows={4}
                        onUpdate={(source) => setDraft({...draft, source})}
                    />
                    <Flex gap="spacing-3" wrap>
                        {(['markdown', 'view'] as const).map((key) => {
                            const title = modules[key];
                            const update = (code: string) => {
                                setDraft((prev) => ({...prev, [key]: code}));
                                setUrls((prev) => ({...prev, [key]: ''}));
                            };
                            return (
                                <Flex
                                    key={key}
                                    direction="column"
                                    gap="spacing-2"
                                    style={{flex: '1 1 320px'}}
                                >
                                    <label htmlFor={id + key}>{title} module</label>
                                    <TextArea
                                        id={id + key}
                                        value={draft[key]}
                                        rows={12}
                                        onUpdate={update}
                                    />
                                    <label>
                                        {title} bundle file{' '}
                                        <input
                                            type="file"
                                            accept=".mjs,.js"
                                            onChange={async (event) => {
                                                const file = event.target.files?.[0];
                                                if (file) update(await file.text());
                                            }}
                                        />
                                    </label>
                                    <TextInput
                                        label={title + ' bundle URL'}
                                        placeholder="https://"
                                        value={urls[key]}
                                        onUpdate={(url) => setUrls({...urls, [key]: url})}
                                    />
                                </Flex>
                            );
                        })}
                    </Flex>
                </Flex>
            </details>
            {error && <div role="alert">{error}</div>}
            {installed.map((entry) => (
                <Flex key={entry.directive.name} alignItems="center" gap="spacing-2" wrap>
                    <Button onClick={() => insert(entry.directive)}>
                        Insert {entry.directive.name}
                    </Button>
                    <Button
                        onClick={() => {
                            edit(entry.draft);
                            if (panel.current) panel.current.open = true;
                        }}
                    >
                        Edit {entry.directive.name}
                    </Button>
                    <Button onClick={() => disconnect(entry)}>
                        Disconnect {entry.directive.name}
                    </Button>
                </Flex>
            ))}
        </Flex>
    );
}

async function fetchBundle(url: string) {
    if (new URL(url).protocol !== 'https:') throw new Error('Use an HTTPS URL');
    const response = await fetch(url, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        redirect: 'error',
    });
    if (!response.ok) throw new Error(`Could not load bundle (${response.status})`);
    return response.text();
}
