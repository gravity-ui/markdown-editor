import {useLayoutEffect, useMemo} from 'react';

import {useMarkupCore} from 'src/markup/useMarkupCore';
import {useWysiwygCore} from 'src/wysiwyg/useWysiwygCore';

import {EditorImpl} from './Editor';
import {createEditorRuntime} from './createEditorRuntime';
import type {MarkdownEditorInstance} from './editor-public-types';
import type {MarkdownEditorMode, MarkdownEditorOptions} from './types';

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

    useLayoutEffect(() => {
        function onToolbarAction({editorMode, id}: {editorMode: MarkdownEditorMode; id: string}) {
            editor.logger.action({mode: editorMode, source: 'toolbar', action: id});
        }

        editor.on('toolbar-action', onToolbarAction);
        return () => {
            editor.off('toolbar-action', onToolbarAction);
            editor.destroy();
        };
    }, [editor]);
    return editor;
}
