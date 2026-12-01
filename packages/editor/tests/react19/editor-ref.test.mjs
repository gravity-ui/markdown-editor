import assert from 'node:assert/strict';
import {rm} from 'node:fs/promises';
import path from 'node:path';
import {after, before, test} from 'node:test';

import {createElement, version} from 'react';

import {JSDOM} from 'jsdom';
import {flushSync} from 'react-dom';
import {createRoot} from 'react-dom/client';

import {bundle} from '../bundle-test/standalone-editor.mjs';

const file = path.join(import.meta.dirname, 'build/editor-ref.cjs');
let api;

before(async () => {
    assert.match(version, /^19\./);
    const {window} = new JSDOM('<div id="root"></div>', {pretendToBeVisual: true});
    Object.assign(globalThis, {
        window,
        document: window.document,
        Element: window.Element,
        HTMLElement: window.HTMLElement,
        Node: window.Node,
        MutationObserver: window.MutationObserver,
        requestAnimationFrame: window.requestAnimationFrame.bind(window),
        cancelAnimationFrame: window.cancelAnimationFrame.bind(window),
        getComputedStyle: window.getComputedStyle.bind(window),
    });

    await bundle(
        "export {useMarkdownWysiwygEditor, MarkdownWysiwygEditorView, useMarkdownMarkupEditor, MarkdownMarkupEditorView} from '@gravity-ui/markdown-editor'",
        file,
        {format: 'cjs', external: ['react', 'react-dom']},
    );
    api = (await import(file)).default;
});

after(async () => {
    globalThis.window.close();
    await rm(file, {force: true});
    await rm(file.replace(/\.cjs$/, '.css'), {force: true});
});

test('should clean up the WYSIWYG view ref on unmount in React 19', (t) => {
    checkRefCleanup(t, api.useMarkdownWysiwygEditor, api.MarkdownWysiwygEditorView);
});

test('should clean up the markup view ref on unmount in React 19', (t) => {
    checkRefCleanup(t, api.useMarkdownMarkupEditor, api.MarkdownMarkupEditorView);
});

function checkRefCleanup(t, useEditor, View) {
    const container = globalThis.document.getElementById('root');
    const cleanup = t.mock.fn();
    const ref = t.mock.fn(() => cleanup);
    function Editor() {
        const editor = useEditor({initial: {toolbarVisible: false}});
        return createElement(View, {
            editor,
            ref,
            stickyToolbar: false,
            settingsVisible: false,
            qa: 'editor',
        });
    }

    const root = createRoot(container);
    flushSync(() => root.render(createElement(Editor)));
    const element = container.querySelector('[data-qa="editor"]');
    assert.ok(element);
    assert.equal(ref.mock.calls[0].arguments[0], element);
    root.unmount();
    assert.equal(ref.mock.callCount(), 1);
    assert.equal(cleanup.mock.callCount(), 1);
}
