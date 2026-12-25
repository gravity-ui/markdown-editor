import * as directives from '@diplodoc/directive';
import * as state from '@gravity-ui/markdown-editor/pm/state';
import type {Extension, ExtensionWithOptions} from '@gravity-ui/markdown-editor/wysiwyg/core';
import type {MarkdownIt} from 'markdown-it';

export type Draft = {
    name: string;
    sample: string;
    markdown: string;
    editor: string;
};

export type Installed = {
    draft: Draft;
    markdown: (md: MarkdownIt) => void;
    extension: Extension;
};

// Only the demo loads code. The editor receives ordinary extension functions.
export async function loadExtension(draft: Draft): Promise<Installed> {
    const [markdown, editor] = await Promise.all([
        loadModule<(md: MarkdownIt, api: typeof directives) => void>(draft.markdown, 'Markdown'),
        loadModule<ExtensionWithOptions<typeof state>>(draft.editor, 'Editor'),
    ]);
    const plugin = (md: MarkdownIt) => markdown(md, directives);
    return {
        draft,
        markdown: plugin,
        extension(builder) {
            builder.configureMd((md) => md.use(plugin));
            builder.use(editor, state);
        },
    };
}

async function loadModule<T>(code: string, label: string): Promise<T> {
    const url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}));
    try {
        const module = await import(/* webpackIgnore: true */ /* @vite-ignore */ url);
        if (typeof module.default !== 'function') {
            throw new Error(`${label} module must export a default function`);
        }
        return module.default;
    } finally {
        URL.revokeObjectURL(url);
    }
}

export async function fetchModule(url: string) {
    if (new URL(url).protocol !== 'https:') throw new Error('Use an HTTPS URL');
    const response = await fetch(url, {
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
    });
    if (!response.ok) throw new Error(`Could not load module (${response.status})`);
    return response.text();
}
