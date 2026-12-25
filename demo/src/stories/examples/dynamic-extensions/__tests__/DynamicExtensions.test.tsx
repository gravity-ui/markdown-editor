import type {MarkdownEditorMode} from '@gravity-ui/markdown-editor';
import {ThemeProvider, Toaster, ToasterProvider} from '@gravity-ui/uikit';
import {type Root, createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {afterEach, assert, beforeEach, describe, expect, it, vi} from 'vitest';

import {DynamicExtensionsExample} from '../DynamicExtensions';

const source = 'Before\n\n:::callout\nOne\n:::\n\nAfter';

describe('DynamicExtensionsExample', () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        container = document.createElement('div');
        document.body.append(container);
        root = createRoot(container);
    });

    afterEach(async () => {
        await act(async () => root.unmount());
        container.remove();
    });

    async function render(initial: string, mode: MarkdownEditorMode) {
        await act(async () =>
            root.render(
                <ThemeProvider>
                    <ToasterProvider toaster={new Toaster()}>
                        <DynamicExtensionsExample initial={initial} mode={mode} />
                    </ToasterProvider>
                </ThemeProvider>,
            ),
        );
    }

    function findButton(name: string) {
        const button = Array.from(container.querySelectorAll('button')).find(
            ({textContent}) => textContent === name,
        );
        assert(button);
        return button;
    }

    async function click(name: string) {
        await act(async () => findButton(name).click());
    }

    async function fill(label: string, value: string) {
        const field = container.querySelector(`textarea[aria-label="${label}"]`);
        assert(field instanceof HTMLTextAreaElement);
        await act(async () => {
            field.focus();
            field.setRangeText(value, 0, field.value.length);
            field.dispatchEvent(new Event('input', {bubbles: true}));
        });
    }

    function getEditor() {
        assert(window.mdEditor);
        return window.mdEditor;
    }

    const getBlock = () => container.querySelector('.ProseMirror .callout');

    it('should connect and disconnect the extension without changing the Markdown', async () => {
        await render(source, 'wysiwyg');
        expect(getBlock()).toBeNull();

        await click('Connect');
        await vi.waitFor(() => expect(getBlock()?.textContent).toBe('One'));

        await click('Disconnect');
        expect(getBlock()).toBeNull();
        expect(getEditor().currentMode).toBe('wysiwyg');
        expect(getEditor().getValue()).toBe(source);
    });

    it('should connect the extension to a document edited without it', async () => {
        await render(source, 'wysiwyg');
        await act(async () => getEditor().append('Edited'));

        await click('Connect');

        await vi.waitFor(() => expect(getBlock()?.textContent).toBe('One'));
        expect(getEditor().getValue()).toContain('Edited');
    });

    it('should keep the markup mode', async () => {
        await render(source, 'markup');

        await click('Connect');
        await vi.waitFor(() => expect(findButton('Disconnect').disabled).toBe(false));

        expect(getEditor().currentMode).toBe('markup');
        expect(getEditor().getValue()).toBe(source);
        await act(async () => getEditor().setEditorMode('wysiwyg'));
        expect(getBlock()?.textContent).toBe('One');
    });

    it('should show the error and keep the editor without a broken extension', async () => {
        await render(source, 'wysiwyg');
        const code = "export default () => (builder) => builder.addNodeSpec('callout', () => ({}))";
        await fill('WYSIWYG extension', code);

        await click('Connect');

        await vi.waitFor(() =>
            expect(container.textContent).toContain('Missing serializer for node "callout"'),
        );
        expect(findButton('Disconnect').disabled).toBe(true);
        expect(getEditor().getValue()).toBe(source);
    });
});
