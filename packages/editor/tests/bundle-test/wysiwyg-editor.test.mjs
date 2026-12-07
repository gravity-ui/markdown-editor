import assert from 'node:assert/strict';
import {test} from 'node:test';

import {testConsumer} from './standalone-editor.mjs';

const foreignModules = [
    /build\/esm\/markup\//,
    /build\/esm\/bundle\/markup\//,
    /build\/esm\/bundle\/(?:Editor|useMarkdownEditor|MarkdownEditorView|MarkupEditorComponent|MarkupEditorView|SplitModeView)\.js$/,
    /build\/esm\/bundle\/config\/markup\.js$/,
    /build\/esm\/(?:modules\/toolbars|bundle\/toolbar)\/markup\//,
    /build\/esm\/extensions\/additional\/GPT\/MarkupGpt\//,
];

for (const preset of ['default', 'explicit']) {
    test(`should isolate the WYSIWYG consumer with ${preset} toolbar configuration`, async (t) => {
        const explicit = preset === 'explicit';
        const api = await testConsumer(
            t,
            `wysiwyg-editor/${preset}.mjs`,
            `
                import {createElement} from 'react';
                import {
                    useMarkdownWysiwygEditor,
                    MarkdownWysiwygEditorView,
                    MarkdownWysiwygEditorProvider,
                    useMarkdownWysiwygEditorContext,
                } from '@gravity-ui/markdown-editor';
                ${explicit ? "import {wysiwygToolbarsPresets} from '@gravity-ui/markdown-editor/toolbars';" : ''}
                export function Editor() {
                    const editor = useMarkdownWysiwygEditor({initial: {markup: 'Hello'}});
                    return createElement(MarkdownWysiwygEditorView, {
                        editor,
                        stickyToolbar: true,
                        ${explicit ? 'toolbarsPreset: wysiwygToolbarsPresets.full,' : ''}
                    });
                }
                export {MarkdownWysiwygEditorProvider, useMarkdownWysiwygEditorContext};
            `,
            {core: /build\/esm\/bundle\/wysiwyg\/WysiwygCore\.js$/, foreignModules},
        );
        assert.equal(typeof api.Editor, 'function');
        assert.ok(api.MarkdownWysiwygEditorProvider);
        assert.equal(typeof api.useMarkdownWysiwygEditorContext, 'function');
    });
}

test('should expose the standalone API through CommonJS', async (t) => {
    const {default: api} = await testConsumer(
        t,
        'wysiwyg-editor/commonjs.mjs',
        `
            const api = require('@gravity-ui/markdown-editor');
            const {createElement} = require('react');
            const {renderToString} = require('react-dom/server');
            function ContextValue() {
                const editor = api.useMarkdownWysiwygEditorContext();
                return createElement('span', null, editor.toolbarVisible ? 'visible' : 'hidden');
            }
            function Editor() {
                const editor = api.useMarkdownWysiwygEditor({initial: {toolbarVisible: false}});
                return createElement(api.MarkdownWysiwygEditorProvider, {value: editor}, createElement(ContextValue));
            }
            module.exports = {
                render: () => renderToString(createElement(Editor)),
                MarkdownWysiwygEditorView: api.MarkdownWysiwygEditorView,
            };
        `,
    );
    assert.ok(api.MarkdownWysiwygEditorView);
    assert.equal(api.render(), '<span>hidden</span>');
});
