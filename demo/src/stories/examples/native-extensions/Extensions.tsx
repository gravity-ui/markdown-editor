import {useId, useRef, useState} from 'react';

import {Button, Flex, Text, TextArea, TextInput} from '@gravity-ui/uikit';

import {panel, rating, toggle} from './examples';
import {type Draft, type Installed, fetchModule, loadExtension} from './modules';

type Props = {
    apply: (extensions: Installed[]) => void;
    insert: (sample: string) => void;
};

export function Extensions({apply, insert}: Props) {
    const id = useId();
    const details = useRef<HTMLDetailsElement>(null);
    const [draft, setDraft] = useState<Draft>(rating);
    const [installed, setInstalled] = useState<Installed[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const current = installed.find((item) => item.draft.name === draft.name);

    function edit(value: Draft) {
        setDraft(value);
        setError('');
    }

    async function update(remove?: Installed) {
        setLoading(true);
        setError('');
        try {
            const next = [...installed];
            if (remove) {
                next.splice(next.indexOf(remove), 1);
            } else {
                const entry = await loadExtension(draft);
                if (current) next[next.indexOf(current)] = entry;
                else next.push(entry);
            }
            apply(next);
            setInstalled(next);
        } catch (err) {
            setError(String(err));
        } finally {
            setLoading(false);
        }
    }

    return (
        <Flex direction="column" gap="spacing-3">
            <Flex alignItems="center" gap="spacing-2" wrap>
                <Text variant="subheader-2">Template</Text>
                {[rating, toggle, panel].map((item) => (
                    <Button
                        key={item.name}
                        selected={draft.name === item.name}
                        onClick={() => edit(item)}
                    >
                        {item.name}
                    </Button>
                ))}
                <Button
                    view="action"
                    loading={loading}
                    disabled={!draft.name.trim()}
                    onClick={() => update()}
                >
                    {current ? 'Update' : 'Connect'} {draft.name}
                </Button>
            </Flex>
            <Text color="warning">
                Only connect trusted code. Both modules run with full access to this page. Changing
                extensions resets undo history.
            </Text>
            <details ref={details}>
                <summary>Edit modules or load a bundle</summary>
                <Flex direction="column" gap="spacing-2" style={{marginTop: 12}}>
                    <TextInput
                        label="Extension name"
                        value={draft.name}
                        onUpdate={(name) => setDraft({...draft, name})}
                    />
                    <label htmlFor={id}>Markdown to insert</label>
                    <TextArea
                        id={id}
                        value={draft.sample}
                        rows={3}
                        onUpdate={(sample) => setDraft({...draft, sample})}
                    />
                    <Flex gap="spacing-3" wrap>
                        <ModuleInput
                            title="Markdown"
                            value={draft.markdown}
                            onUpdate={(markdown) => setDraft((prev) => ({...prev, markdown}))}
                        />
                        <ModuleInput
                            title="Editor"
                            value={draft.editor}
                            onUpdate={(editor) => setDraft((prev) => ({...prev, editor}))}
                        />
                    </Flex>
                </Flex>
            </details>
            {error && <div role="alert">{error}</div>}
            {installed.map((entry) => (
                <Flex key={entry.draft.name} gap="spacing-2" wrap>
                    <Button onClick={() => insert(entry.draft.sample)}>
                        Insert {entry.draft.name}
                    </Button>
                    <Button
                        onClick={() => {
                            edit(entry.draft);
                            if (details.current) details.current.open = true;
                        }}
                    >
                        Edit {entry.draft.name}
                    </Button>
                    <Button disabled={loading} onClick={() => update(entry)}>
                        Disconnect {entry.draft.name}
                    </Button>
                </Flex>
            ))}
        </Flex>
    );
}

function ModuleInput({
    title,
    value,
    onUpdate,
}: {
    title: string;
    value: string;
    onUpdate: (code: string) => void;
}) {
    const id = useId();
    const [url, setUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    async function load(file?: File) {
        setLoading(true);
        setError('');
        try {
            onUpdate(await (file ? file.text() : fetchModule(url)));
            setUrl('');
        } catch (err) {
            setError(String(err));
        } finally {
            setLoading(false);
        }
    }

    return (
        <Flex direction="column" gap="spacing-2" style={{flex: '1 1 320px'}}>
            <label htmlFor={id}>{title} module</label>
            <TextArea id={id} value={value} rows={14} onUpdate={onUpdate} />
            <label>
                {title} bundle file{' '}
                <input
                    type="file"
                    accept=".js,.mjs"
                    disabled={loading}
                    onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) load(file);
                    }}
                />
            </label>
            <Flex gap="spacing-2">
                <TextInput
                    label={title + ' URL'}
                    value={url}
                    onUpdate={setUrl}
                    placeholder="https://"
                />
                <Button disabled={!url} loading={loading} onClick={() => load()}>
                    Load {title}
                </Button>
            </Flex>
            {error && <div role="alert">{error}</div>}
        </Flex>
    );
}
