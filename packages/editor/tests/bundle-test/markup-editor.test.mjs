import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {test} from 'node:test';

import {bundle, emittedModules} from './standalone-editor.mjs';

const localBuild = path.join(import.meta.dirname, 'build/markup-editor');
const foreignModules = [
    /prosemirror-/,
    /build\/esm\/core\/(?:Editor|ExtensionBuilder|ExtensionsManager)\.js$/,
    /build\/esm\/bundle\/wysiwyg\//,
    /build\/esm\/bundle\/(?:Editor|useMarkdownEditor|MarkdownEditorView|WysiwygEditorComponent|WysiwygEditorView|wysiwyg-preset)\.js$/,
    /build\/esm\/bundle\/config\/(?:wysiwyg|w-heading-config)\.js$/,
    /build\/esm\/(?:modules\/toolbars|bundle\/toolbar)\/wysiwyg\//,
    /build\/esm\/extensions\/(?:base|behavior|markdown)\//,
    /build\/esm\/extensions\/additional\/(?:FoldingHeading|Math|Mermaid|QuoteLink|YfmHtmlBlock|GPT\/gptExtension)\//,
    /build\/esm\/extensions\/yfm\/(?!Color\/(?:const|ColorSpecs\/const)\.js$)/,
];

for (const preset of ['default', 'explicit']) {
    test(`should isolate the markup consumer with ${preset} toolbar configuration`, async (t) => {
        const outfile = path.join(localBuild, `${preset}.mjs`);
        t.after(() => {
            fs.rmSync(outfile, {force: true});
            fs.rmSync(outfile.replace(/\.mjs$/, '.css'), {force: true});
        });
        const explicit = preset === 'explicit';
        const {metafile} = await bundle(
            `
                import {createElement} from 'react';
                import {
                    useMarkdownMarkupEditor,
                    MarkdownMarkupEditorView,
                    MarkdownMarkupEditorProvider,
                    useMarkdownMarkupEditorContext,
                } from '@gravity-ui/markdown-editor';
                ${explicit ? "import {markupToolbarsPresets} from '@gravity-ui/markdown-editor/toolbars';" : ''}
                export function Editor() {
                    const editor = useMarkdownMarkupEditor({
                        initial: {markup: 'Hello'},
                        markupConfig: {renderPreview: ({getValue}) => getValue()},
                    });
                    return createElement(MarkdownMarkupEditorView, {
                        editor,
                        stickyToolbar: true,
                        ${explicit ? 'toolbarsPreset: markupToolbarsPresets.full,' : ''}
                    });
                }
                export {MarkdownMarkupEditorProvider, useMarkdownMarkupEditorContext};
            `,
            outfile,
            {minify: true, treeShaking: true, metafile: true},
        );
        const emitted = emittedModules(metafile);
        assert.ok(
            emitted.some((file) => /build\/esm\/bundle\/markup\/MarkupCore\.js$/.test(file)),
            'The fixture must include the working markup core',
        );
        assert.deepEqual(
            emitted.filter((file) => foreignModules.some((pattern) => pattern.test(file))),
            [],
            'The markup consumer includes WYSIWYG-only implementation',
        );
        const api = await import(outfile);
        assert.equal(typeof api.Editor, 'function');
        assert.ok(api.MarkdownMarkupEditorProvider);
        assert.equal(typeof api.useMarkdownMarkupEditorContext, 'function');
    });
}

test('should expose the markup standalone API through CommonJS', async (t) => {
    const outfile = path.join(localBuild, 'commonjs.mjs');
    t.after(() => {
        fs.rmSync(outfile, {force: true});
        fs.rmSync(outfile.replace(/\.mjs$/, '.css'), {force: true});
    });
    await bundle(
        `
            const api = require('@gravity-ui/markdown-editor');
            const {createElement} = require('react');
            const {renderToString} = require('react-dom/server');
            function ContextValue() {
                const editor = api.useMarkdownMarkupEditorContext();
                return createElement('span', null, editor.previewVisible ? 'preview' : 'source');
            }
            function Editor() {
                const editor = api.useMarkdownMarkupEditor({markupConfig: {renderPreview: () => null}});
                editor.changePreviewVisible(true);
                return createElement(api.MarkdownMarkupEditorProvider, {value: editor}, createElement(ContextValue));
            }
            module.exports = {
                render: () => renderToString(createElement(Editor)),
                MarkdownMarkupEditorView: api.MarkdownMarkupEditorView,
            };
        `,
        outfile,
    );
    const {default: api} = await import(outfile);
    assert.ok(api.MarkdownMarkupEditorView);
    assert.equal(api.render(), '<span>preview</span>');
});
