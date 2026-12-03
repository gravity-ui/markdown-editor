import assert from 'node:assert/strict';
import {test} from 'node:test';

import {testConsumer} from './standalone-editor.mjs';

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
        const explicit = preset === 'explicit';
        const api = await testConsumer(
            t,
            `markup-editor/${preset}.mjs`,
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
            {core: /build\/esm\/bundle\/markup\/MarkupCore\.js$/, foreignModules},
        );
        assert.equal(typeof api.Editor, 'function');
        assert.ok(api.MarkdownMarkupEditorProvider);
        assert.equal(typeof api.useMarkdownMarkupEditorContext, 'function');
    });
}

test('should expose the markup standalone API through CommonJS', async (t) => {
    const {default: api} = await testConsumer(
        t,
        'markup-editor/commonjs.mjs',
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
    );
    assert.ok(api.MarkdownMarkupEditorView);
    assert.equal(api.render(), '<span>preview</span>');
});
