import {type RefObject, useEffect} from 'react';

import {useKey} from 'react-use';

import {isMac} from 'src/utils/platform';

import type {MarkdownEditorInstance} from '../../editor-public-types';
import type {ModeEvents} from '../../shared/events';

type PreviewControls = Pick<MarkdownEditorInstance, 'previewVisible' | 'changePreviewVisible'>;

/** @internal */
export function usePreviewShortcut(editor: PreviewControls, enabled: boolean) {
    useKey(
        (e) => enabled && hasModKey(e) && e.shiftKey && e.code === 'KeyP',
        (e) => {
            e.preventDefault();
            editor.changePreviewVisible();
        },
        {event: 'keydown'},
        [editor, enabled],
    );
}

/** @internal */
export function usePreviewSubmit(
    editor: PreviewControls & Pick<ModeEvents, 'emit'>,
    wrapper: RefObject<HTMLDivElement>,
    {
        enableSubmitInPreview = true,
        hidePreviewAfterSubmit = false,
    }: {
        enableSubmitInPreview?: boolean;
        hidePreviewAfterSubmit?: boolean;
    },
) {
    const showPreview = editor.previewVisible;
    useEffect(() => {
        if (showPreview) wrapper.current?.focus();
    }, [wrapper, editor, showPreview]);

    useKey(
        (e) =>
            enableSubmitInPreview &&
            showPreview &&
            document.activeElement === wrapper.current &&
            hasModKey(e) &&
            e.code === 'Enter',
        () => {
            editor.emit('submit', null);
            if (hidePreviewAfterSubmit) editor.changePreviewVisible(false);
        },
        {event: 'keydown'},
        [editor, wrapper, enableSubmitInPreview, hidePreviewAfterSubmit, showPreview],
    );
}

function hasModKey(event: KeyboardEvent) {
    return isMac() ? event.metaKey : event.ctrlKey;
}
