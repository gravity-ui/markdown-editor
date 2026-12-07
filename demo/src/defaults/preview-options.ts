import type {BrowserPluginConfiguration} from '@diplodoc/transform/browser';
import {createHighlightJsHighlighter} from '@diplodoc/transform/browser/minimal';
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
