import {useLayoutEffect, useMemo} from 'react';

import {useMobile} from '@gravity-ui/uikit';

import {EditorImpl} from './Editor';
import {createEditorRuntime} from './createEditorRuntime';
import type {MarkdownEditorInstance} from './editor-public-types';
import {useMarkupCore} from './markup/useMarkupCore';
import type {MarkdownEditorMode, MarkdownEditorOptions} from './types';
import {useWysiwygCore} from './wysiwyg/useWysiwygCore';

export type UseMarkdownEditorProps = MarkdownEditorOptions;

export function useMarkdownEditor(
    props: UseMarkdownEditorProps,
    deps: React.DependencyList = [],
): MarkdownEditorInstance {
    const mobile = useMobile();
    const {
        options: editorOptions,
        events,
        markupState: editorMarkupState,
        getInitialMarkup,
    } = useMemo(() => createEditorRuntime(props, mobile), deps);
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
