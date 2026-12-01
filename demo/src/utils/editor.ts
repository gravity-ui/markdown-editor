import type {
    MarkdownEditorInstance,
    MarkdownMarkupEditorInstance,
    MarkdownWysiwygEditorInstance,
} from '@gravity-ui/markdown-editor';
// @ts-expect-error Internal declarations are removed from the package build.
import {getWysiwygBinding} from '@gravity-ui/markdown-editor/_/bundle/wysiwyg/binding.js';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';

export type WysiwygPlaygroundEditor = MarkdownEditorInstance | MarkdownWysiwygEditorInstance;
export type PlaygroundEditor = WysiwygPlaygroundEditor | MarkdownMarkupEditorInstance;

type SelectionEvents = {
    on(event: 'rerender-toolbar', listener: () => void): void;
    off(event: 'rerender-toolbar', listener: () => void): void;
};

type StandaloneBinding = SelectionEvents & {readonly wysiwygEditor: {readonly view: EditorView}};
type DualModeEditor = MarkdownEditorInstance &
    SelectionEvents & {readonly _wysiwygView?: EditorView};

// Keep the untyped internal import at this boundary.
const getBinding: (editor: MarkdownWysiwygEditorInstance) => StandaloneBinding = getWysiwygBinding;

export function getWysiwygView(editor: WysiwygPlaygroundEditor): EditorView | undefined {
    return 'currentMode' in editor
        ? (editor as DualModeEditor)._wysiwygView
        : getBinding(editor).wysiwygEditor.view;
}

export function subscribeToSelection(
    editor: WysiwygPlaygroundEditor,
    listener: () => void,
): () => void {
    const owner: SelectionEvents =
        'currentMode' in editor ? (editor as DualModeEditor) : getBinding(editor);
    owner.on('rerender-toolbar', listener);
    return () => owner.off('rerender-toolbar', listener);
}
