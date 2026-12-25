import * as directive from '@diplodoc/directive';
import {FullPreset} from '@gravity-ui/markdown-editor/_/wysiwyg/presets/full.js';
import * as model from '@gravity-ui/markdown-editor/pm/model';
import * as state from '@gravity-ui/markdown-editor/pm/state';
import * as view from '@gravity-ui/markdown-editor/pm/view';
import {type Extension, ExtensionsManager} from '@gravity-ui/markdown-editor/wysiwyg/core';
import type {MarkdownIt} from 'markdown-it';

// A second copy of ProseMirror inside a bundle is incompatible with the editor schema.
const dependencies = {directive, pm: {model, state, view}};

export type DynamicExtension = {
    plugin: (md: MarkdownIt) => void;
    wysiwyg: Extension;
};

export async function loadExtension(form: FormData): Promise<DynamicExtension> {
    const [plugin, wysiwyg] = await Promise.all([
        loadModule<DynamicExtension['plugin']>(form, 'plugin'),
        loadModule<DynamicExtension['wysiwyg']>(form, 'wysiwyg'),
    ]);
    return {
        plugin,
        wysiwyg: (builder) => {
            builder.configureMd((md) => md.use(plugin)).use(wysiwyg);
        },
    };
}

/** Throws when the editor cannot build its schema with the extension or parse the current document. */
export function checkExtension({wysiwyg}: DynamicExtension, markup: string) {
    new ExtensionsManager({extensions: (builder) => builder.use(FullPreset, {}).use(wysiwyg)})
        .buildDeps()
        .markupParser.parse(markup);
}

async function loadModule<T>(form: FormData, name: keyof DynamicExtension): Promise<T> {
    const url = await getModuleUrl(form, name);
    const {default: create} = await import(/* webpackIgnore: true */ /* @vite-ignore */ url);
    if (typeof create !== 'function') {
        throw new Error(`The "${name}" module must have a function as its default export`);
    }
    return create(dependencies);
}

async function getModuleUrl(form: FormData, name: keyof DynamicExtension) {
    const value = form.get(name) ?? '';
    if (form.get(`${name}-source`) === 'link') return String(value);
    const code = value instanceof File ? await value.text() : value;
    return `data:text/javascript;charset=utf-8,${encodeURIComponent(code)}`;
}
