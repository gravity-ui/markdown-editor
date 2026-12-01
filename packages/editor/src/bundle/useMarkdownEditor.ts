import {useMemo} from 'react';

import {EditorImpl} from './Editor';
import type {MarkdownEditorInstance} from './editor-public-types';
import {useMarkupCore} from './markup/useMarkupCore';
import {createEditorRuntime} from './shared/createEditorRuntime';
import {useEditorLifecycle} from './shared/useEditorLifecycle';
import type {MarkdownEditorOptions} from './types';
import {useWysiwygCore} from './wysiwyg/useWysiwygCore';

export type UseMarkdownEditorProps = MarkdownEditorOptions;

export function useMarkdownEditor(
    props: UseMarkdownEditorProps,
    deps: React.DependencyList = [],
): MarkdownEditorInstance {
    const {
        options: editorOptions,
        events,
        markupState: editorMarkupState,
        getInitialMarkup,
    } = useMemo(() => createEditorRuntime(props), deps);
    const wysiwyg = useWysiwygCore(editorOptions, events, getInitialMarkup);
    const markup = useMarkupCore(editorOptions, events, getInitialMarkup);
    const editor = useMemo(
        () =>
            new EditorImpl(editorOptions, {
                events,
                wysiwyg,
                markup,
                markupState: editorMarkupState,
            }),
        [editorOptions, events, wysiwyg, markup, editorMarkupState],
    );

    useEditorLifecycle(editor);
    return editor;
}
