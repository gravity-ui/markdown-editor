import type {BrowserPluginConfiguration} from '@diplodoc/transform/browser';
import {
    createHighlightJsHighlighter,
    defineLegacyPlugin,
} from '@diplodoc/transform/browser/minimal';
import type {MarkdownItPluginCb} from '@diplodoc/transform/types';
import hljs from 'highlight.js';

export const previewHighlighter = createHighlightJsHighlighter(hljs);

export const previewPreset: BrowserPluginConfiguration = {
    disable: ['underline', 'subscript', 'footnotes', 'task-list'],
    options: {
        cut: {directiveSyntax: 'disabled'},
        notes: {directiveSyntax: 'disabled'},
        tabs: {directiveSyntax: 'disabled'},
        table: {table_ignoreSplittersInInlineCode: false},
    },
};

export function configurePreviewPlugins(plugins: readonly MarkdownItPluginCb[]) {
    return plugins.map((plugin, index) => defineLegacyPlugin({id: `preview-${index}`, plugin})({}));
}
