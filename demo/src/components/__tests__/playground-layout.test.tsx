import {
    MarkdownEditorView,
    MarkdownWysiwygEditorView,
    useMarkdownEditor,
    useMarkdownWysiwygEditor,
} from '@gravity-ui/markdown-editor';
import {ThemeProvider, ToasterProvider} from '@gravity-ui/uikit';
import {toaster} from '@gravity-ui/uikit/toaster-singleton';
import {type Root, createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {afterEach, assert, beforeEach, expect, it, vi} from 'vitest';

import {MarkupOnly} from '../../stories/examples/markup-only/MarkupOnly';
import {PlaygroundLayout} from '../PlaygroundLayout';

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

it('should attach standalone devtools to its document and remove them on unmount', async () => {
    await act(async () => root.render(<Standalone />));
    await act(async () => vi.dynamicImportSettled());
    expect(document.querySelector('prosemirror-dev-toolkit')).not.toBeNull();
    expect(window.editorView?.state.doc.textContent).toBe('Initial text');

    await act(async () => root.render(null));
    expect(document.querySelector('prosemirror-dev-toolkit')).toBeNull();
});

it('should mount the markup-only editor without ProseMirror tools or Markdown output', async () => {
    await renderMarkupOnly();
    expect(window.mdEditor?.getValue()).toBe('Markup text');
    expect(document.querySelector('.cm-content')?.textContent).toBe('Markup text');
    expect(document.querySelector('prosemirror-dev-toolkit')).toBeNull();
    expect(container.querySelector('.playground__preview')).toBeNull();
    expect(container.querySelector('.playground__editor-markup > hr')).toBeNull();
});

it('should submit the current Markdown from the markup-only example', async () => {
    const onSubmit = vi.fn();
    await renderMarkupOnly(onSubmit);
    const input = container.querySelector('.cm-content');
    assert(input && window.mdEditor);
    act(() => window.mdEditor?.replace('**Ready**'));
    act(() => {
        input.dispatchEvent(
            new KeyboardEvent('keydown', {
                key: 'Enter',
                code: 'Enter',
                ctrlKey: true,
                bubbles: true,
            }),
        );
    });
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith('**Ready**');
});

it('should attach and remove devtools on the first markup to wysiwyg round trip', async () => {
    await act(async () => root.render(<DualMode />));
    expect(document.querySelector('prosemirror-dev-toolkit')).toBeNull();
    const editor = window.mdEditor;
    assert(editor && 'setEditorMode' in editor);

    await act(async () => editor.setEditorMode('wysiwyg'));
    await act(async () => vi.dynamicImportSettled());
    expect(document.querySelector('prosemirror-dev-toolkit')).not.toBeNull();
    expect(window.editorView?.state.doc.textContent).toBe('Dual-mode text');

    await act(async () => editor.setEditorMode('markup'));
    expect(document.querySelector('prosemirror-dev-toolkit')).toBeNull();
});

function DualMode() {
    const editor = useMarkdownEditor({
        preset: 'zero',
        initial: {markup: 'Dual-mode text', mode: 'markup'},
    });
    return (
        <ThemeProvider>
            <ToasterProvider toaster={toaster}>
                <PlaygroundLayout
                    editor={editor}
                    view={() => <MarkdownEditorView editor={editor} stickyToolbar={false} />}
                />
            </ToasterProvider>
        </ThemeProvider>
    );
}

function Standalone() {
    const editor = useMarkdownWysiwygEditor({preset: 'zero', initial: {markup: 'Initial text'}});
    return (
        <ThemeProvider>
            <ToasterProvider toaster={toaster}>
                <PlaygroundLayout
                    editor={editor}
                    view={() => <MarkdownWysiwygEditorView editor={editor} stickyToolbar={false} />}
                />
            </ToasterProvider>
        </ThemeProvider>
    );
}

async function renderMarkupOnly(onSubmit?: (markup: string) => void) {
    await act(async () =>
        root.render(
            <ThemeProvider>
                <ToasterProvider toaster={toaster}>
                    <MarkupOnly initialMarkup="Markup text" onSubmit={onSubmit} />
                </ToasterProvider>
            </ThemeProvider>,
        ),
    );
}
