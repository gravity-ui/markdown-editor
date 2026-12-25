// @vitest-environment node
import {readFileSync} from 'node:fs';

import {Plugin} from '@gravity-ui/markdown-editor/pm/state';
import {ExtensionsManager} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {describe, expect, it} from 'vitest';

import {loadExtension} from '../loadExtension';

const assets = new URL('../../../../../tests/visual-tests/public/assets/', import.meta.url);
const pluginUrl = new URL('callout-plugin.js', assets);
const wysiwygUrl = new URL('callout-extension.js', assets);
const pluginCode = readFileSync(pluginUrl, 'utf8');
const wysiwygCode = readFileSync(wysiwygUrl, 'utf8');

const createForm = (source: string, plugin: string | File, wysiwyg: string | File) => {
    const form = new FormData();
    form.set('plugin-source', source);
    form.set('plugin', plugin);
    form.set('wysiwyg-source', source);
    form.set('wysiwyg', wysiwyg);
    return form;
};

describe('loadExtension', () => {
    it.each([
        ['code', pluginCode, wysiwygCode],
        ['file', new File([pluginCode], 'plugin.js'), new File([wysiwygCode], 'wysiwyg.js')],
        ['link', pluginUrl.href, wysiwygUrl.href],
    ])(
        'should connect both parts from a %s and preserve the block through Markdown',
        async (source, plugin, wysiwyg) => {
            const extension = await loadExtension(createForm(source, plugin, wysiwyg));
            const {markupParser, serializer} = new ExtensionsManager({
                extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(extension.wysiwyg),
            }).buildDeps();

            const doc = markupParser.parse(':::callout\nFirst\n\nSecond\n:::');
            const markup = serializer.serialize(doc);

            expect(doc.firstChild?.type.name).toBe('callout');
            expect(markup).toBe(':::callout\n\nFirst\n\nSecond\n\n:::');
            expect(markupParser.parse(markup).toJSON()).toEqual(doc.toJSON());
        },
    );

    it('should pass the ProseMirror modules of the editor to the extension', async () => {
        const code =
            'export default ({pm}) => (builder) => builder.addPlugin(() => new pm.state.Plugin({supplied: true}))';
        const extension = await loadExtension(createForm('code', pluginCode, code));

        const {plugins} = new ExtensionsManager({
            extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(extension.wysiwyg),
        }).build();

        expect(plugins.filter(({spec}) => spec.supplied)).toEqual([expect.any(Plugin)]);
    });

    it.each([
        ['has a syntax error', 'code', 'export default (', SyntaxError],
        ['has no default function', 'code', 'export const plugin = 1', /"wysiwyg".*default export/],
        ['is not available', 'link', new URL('missing.js', assets).href, /missing\.js/],
    ])('should reject the extension when a module %s', async (_name, source, wysiwyg, error) => {
        const form = createForm(source, source === 'link' ? pluginUrl.href : pluginCode, wysiwyg);
        await expect(loadExtension(form)).rejects.toThrow(error);
    });
});
