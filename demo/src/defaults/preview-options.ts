import type {BrowserPluginConfiguration} from '@diplodoc/transform/browser';
import {createHighlightJsHighlighter} from '@diplodoc/transform/browser/minimal';
import hljs from 'highlight.js';

export const previewHighlighter = createHighlightJsHighlighter(hljs);

export const previewPreset: BrowserPluginConfiguration = {
    disable: ['footnotes', 'task-list'],
    options: {
        notes: {notesAutotitle: false},
    },
};
