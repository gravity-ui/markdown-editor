import {useId, useState} from 'react';

import {
    type DirectiveRegistry,
    sandboxedDirective,
} from '@gravity-ui/markdown-editor/wysiwyg/extensions';
import {Button, Flex, Text, TextArea, TextInput} from '@gravity-ui/uikit';

import {rating, toggle} from './examples';

type Registration = {name: string; body: string; remove: () => void};

export function Extensions({
    registry,
    insert,
}: {
    registry: DirectiveRegistry;
    insert: (source: string) => void;
}) {
    const id = useId();
    const [draft, setDraft] = useState(rating);
    const [installed, setInstalled] = useState<Registration[]>([]);
    const [url, setUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const connected = installed.some(({name}) => name === draft.name);

    async function connect() {
        setError('');
        setLoading(true);
        try {
            const {name, body, markdown} = draft;
            const view = url ? await fetchBundle(url) : draft.view;
            const remove = registry.register(
                name,
                sandboxedDirective({title: name, markdown, view}),
            );
            setInstalled((list) => [...list, {name, body, remove}]);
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
                {[rating, toggle].map((example) => (
                    <Button
                        key={example.name}
                        selected={draft.name === example.name}
                        onClick={() => {
                            setDraft(example);
                            setUrl('');
                            setError('');
                        }}
                    >
                        {example.name}
                    </Button>
                ))}
                <Button view="action" loading={loading} disabled={connected} onClick={connect}>
                    Connect {draft.name}
                </Button>
                <Text color="secondary">
                    {connected
                        ? 'Disconnect before editing this extension.'
                        : 'Connect an extension to activate matching blocks.'}
                </Text>
            </Flex>
            <details>
                <summary>Edit extension code or load a bundle</summary>
                <Flex direction="column" gap="spacing-2" style={{marginTop: 12}}>
                    <Text color="secondary">
                        Use trusted, self-contained ES modules. A bundle URL overrides the view
                        code.
                    </Text>
                    <Flex gap="spacing-3" wrap>
                        <TextInput
                            label="Directive name"
                            value={draft.name}
                            onUpdate={(name) => setDraft({...draft, name})}
                        />
                        <TextInput
                            label="Initial value"
                            value={draft.body}
                            onUpdate={(body) => setDraft({...draft, body})}
                        />
                    </Flex>
                    <Flex gap="spacing-3" wrap>
                        <label htmlFor={id + '-markdown'} style={{flex: '1 1 320px'}}>
                            Markdown module
                            <TextArea
                                id={id + '-markdown'}
                                value={draft.markdown}
                                rows={12}
                                onUpdate={(markdown) => setDraft({...draft, markdown})}
                            />
                        </label>
                        <label htmlFor={id + '-view'} style={{flex: '1 1 320px'}}>
                            View module
                            <TextArea
                                id={id + '-view'}
                                value={draft.view}
                                rows={12}
                                onUpdate={(view) => {
                                    setDraft({...draft, view});
                                    setUrl('');
                                }}
                            />
                        </label>
                    </Flex>
                    <label>
                        View bundle file{' '}
                        <input
                            type="file"
                            accept=".mjs,.js"
                            onChange={async (event) => {
                                const file = event.target.files?.[0];
                                if (!file) return;
                                const view = await file.text();
                                setDraft((current) => ({...current, view}));
                                setUrl('');
                            }}
                        />
                    </label>
                    <TextInput
                        label="View bundle URL"
                        placeholder="https://"
                        value={url}
                        onUpdate={setUrl}
                    />
                </Flex>
            </details>
            {error && <div role="alert">{error}</div>}
            {installed.map((entry) => (
                <Flex key={entry.name} alignItems="center" gap="spacing-2" wrap>
                    <Button onClick={() => insert(`::ext-${entry.name}[${entry.body}]`)}>
                        Insert {entry.name}
                    </Button>
                    <Button
                        onClick={() => {
                            entry.remove();
                            setInstalled((list) => list.filter((item) => item !== entry));
                        }}
                    >
                        Disconnect {entry.name}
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
