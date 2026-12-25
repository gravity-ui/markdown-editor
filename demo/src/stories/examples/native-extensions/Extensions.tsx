import {type FormEvent, useId, useState} from 'react';

import {Button, Flex, Text, TextArea, TextInput} from '@gravity-ui/uikit';

import {panel, rating, toggle} from './examples';
import {type Draft, type Installed, fetchModule, loadExtension} from './modules';

type Props = {
    apply: (extensions: Installed[]) => void;
    insert: (sample: string) => void;
};

export function Extensions({apply, insert}: Props) {
    const id = useId();
    const [draft, setDraft] = useState(rating);
    const [installed, setInstalled] = useState(() => new Map<string, Installed>());
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    function field(key: keyof Draft) {
        return {value: draft[key], onUpdate: (value: string) => setDraft({...draft, [key]: value})};
    }

    async function run(task: () => Promise<void>) {
        setLoading(true);
        setError('');
        try {
            await task();
        } catch (err) {
            setError(String(err));
        } finally {
            setLoading(false);
        }
    }

    function update(remove?: string) {
        return run(async () => {
            const next = new Map(installed);
            if (remove) next.delete(remove);
            else next.set(draft.name, await loadExtension(draft));
            apply([...next.values()]);
            setInstalled(next);
        });
    }

    function moduleInput(key: 'editor' | 'markdown', title: string) {
        const input = field(key);
        const load = (code: Promise<string>) => run(async () => input.onUpdate(await code));
        const loadUrl = (event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            const url = new FormData(event.currentTarget).get('url');
            if (url) load(fetchModule(String(url)));
        };
        return (
            <Flex direction="column" gap="spacing-2" style={{flex: '1 1 320px'}}>
                <label htmlFor={id + key}>{title} module</label>
                <TextArea id={id + key} rows={14} {...input} />
                <label>
                    {title} bundle file{' '}
                    <input
                        type="file"
                        accept=".js,.mjs"
                        onChange={(event) => {
                            const target = event.currentTarget;
                            const file = target.files?.[0];
                            if (file) load(file.text());
                            target.value = '';
                        }}
                    />
                </label>
                <form key={draft.name} onSubmit={loadUrl}>
                    <Flex gap="spacing-2">
                        <TextInput
                            name="url"
                            type="url"
                            label={title + ' URL'}
                            placeholder="https://"
                        />
                        <Button type="submit">Load {title}</Button>
                    </Flex>
                </form>
            </Flex>
        );
    }

    const options = new Map([rating, toggle, panel].map((item) => [item.name, item]));
    for (const [name, entry] of installed) options.set(name, entry.draft);
    const active = installed.has(draft.name);

    return (
        <fieldset disabled={loading} style={{margin: 0, padding: 0, border: 0}}>
            <Flex direction="column" gap="spacing-3">
                <Flex alignItems="center" gap="spacing-2" wrap>
                    <Text variant="subheader-2">Extension</Text>
                    {[...options.values()].map((item) => (
                        <Button
                            key={item.name}
                            selected={item.name === draft.name}
                            onClick={() => {
                                setDraft(item);
                                setError('');
                            }}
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
                        {active ? 'Update' : 'Connect'} {draft.name}
                    </Button>
                    {active && (
                        <>
                            <Button onClick={() => insert(draft.sample)}>
                                Insert {draft.name}
                            </Button>
                            <Button onClick={() => update(draft.name)}>
                                Disconnect {draft.name}
                            </Button>
                        </>
                    )}
                </Flex>
                <Text color="warning">
                    Only connect trusted code. Both modules run with full access to this page.
                </Text>
                <details>
                    <summary>Edit modules or load a bundle</summary>
                    <TextInput label="Extension name" {...field('name')} />
                    <label htmlFor={id}>Markdown to insert</label>
                    <TextArea id={id} rows={3} {...field('sample')} />
                    <Flex gap="spacing-3" wrap>
                        {moduleInput('markdown', 'Markdown')}
                        {moduleInput('editor', 'Editor')}
                    </Flex>
                </details>
                {error && <div role="alert">{error}</div>}
            </Flex>
        </fieldset>
    );
}
