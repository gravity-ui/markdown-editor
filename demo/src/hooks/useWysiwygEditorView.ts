import {useLayoutEffect, useState} from 'react';

import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';

import {type WysiwygPlaygroundEditor, getWysiwygView} from '../utils/editor';

export function useWysiwygEditorView(editor: WysiwygPlaygroundEditor | undefined) {
    const [state, setState] = useState<{editor: WysiwygPlaygroundEditor; view?: EditorView}>();

    useLayoutEffect(() => {
        // Read the view after the editor renders its new mode.
        setState(editor && {editor, view: getWysiwygView(editor)});
    }, [editor]);

    return state && state.editor === editor ? state.view : undefined;
}
