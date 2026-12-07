import {useEffect, useMemo, useState} from 'react';

import {cn} from 'src/classname';
import {i18n} from 'src/i18n/bundle';
import type {Receiver} from 'src/utils/event-emitter';

import type {MarkdownEditorInstance} from '../editor-public-types';
import type {EventMap} from '../events';

const visuallyHiddenCn = cn('visually-hidden');

type TabFocusEditor = Pick<MarkdownEditorInstance, 'tabFocusMode'> &
    Receiver<Pick<EventMap, 'change-tab-focus-mode'>>;

/** @internal */
export function TabFocusModeAnnouncer({editor}: {editor: TabFocusEditor}) {
    const [announcement, setAnnouncement] = useState('');
    const initialMode = useMemo(() => editor.tabFocusMode, [editor]);

    useEffect(() => {
        setAnnouncement('');
        const onModeChange = () => {
            const mode = editor.tabFocusMode;
            setAnnouncement(
                i18n(mode === 'focus' ? 'tab-focus-mode_focus' : 'tab-focus-mode_indent'),
            );
        };
        editor.on('change-tab-focus-mode', onModeChange);

        const currentMode = editor.tabFocusMode;
        if (currentMode !== initialMode) {
            onModeChange();
        }

        return () => {
            editor.off('change-tab-focus-mode', onModeChange);
        };
    }, [editor, initialMode]);

    return (
        <span className={visuallyHiddenCn()} role="status" aria-live="polite">
            {announcement}
        </span>
    );
}
