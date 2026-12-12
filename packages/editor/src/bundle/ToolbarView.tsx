import {useCallback, useLayoutEffect, useRef, useState} from 'react';

import type {QAProps} from '@gravity-ui/uikit';

import {LAYOUT} from 'src/common/layout';
import {typedMemo} from 'src/common/react-utils/memo';
import {useSticky} from 'src/common/react-utils/useSticky';
import {
    FlexToolbar,
    type FlexToolbarProps,
    type ToolbarData,
    type ToolbarDisplay,
    type ToolbarEvents,
    type ToolbarItemData,
} from 'src/common/toolbar';
import type {ClassNameProps} from 'src/common/utils/classname';
import {EventEmitter} from 'src/common/utils/event-emitter';

import {i18n} from '../i18n/menubar';

import type {EditorInt} from './Editor';
import {stickyCn} from './sticky';
import type {MarkdownEditorMode} from './types';

const MemoizedFlexibleToolbar = typedMemo(FlexToolbar);

export type ToolbarViewProps<T> = ClassNameProps &
    QAProps & {
        editor: EditorInt;
        editorMode: MarkdownEditorMode;
        toolbarEditor: T;
        toolbarConfig: ToolbarData<T>;
        settingsVisible?: boolean;
        hiddenActionsConfig?: ToolbarItemData<T>[];
        children?: React.ReactNode;
        stickyToolbar: boolean;
        toolbarDisplay?: ToolbarDisplay;
    };

export function ToolbarView<T>({
    editor,
    editorMode,
    toolbarEditor,
    toolbarConfig,
    toolbarDisplay,
    hiddenActionsConfig,
    settingsVisible,
    className,
    children,
    stickyToolbar,
    qa,
}: ToolbarViewProps<T>) {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const isStickyActive = useSticky(wrapperRef) && stickyToolbar;

    const mobile = editor.mobile;
    const {t} = i18n.useTranslation();
    const dotsTitle = useCallback(() => t('more_action'), [t]);
    const [toolbarEvents] = useState(() => new EventEmitter<ToolbarEvents>());

    const handleAction = useCallback<NonNullable<FlexToolbarProps<T>['onAction']>>(
        (id, attrs) => editor.emit('toolbar-action', {id, attrs, editorMode}),
        [editor, editorMode],
    );

    const handleFocus = useCallback(() => {
        editor.focus();
    }, [editor]);

    useLayoutEffect(() => {
        const onRerender = () => {
            toolbarEvents.emit('update', null);
        };

        editor.on('rerender-toolbar', onRerender);
        return () => {
            editor.off('rerender-toolbar', onRerender);
        };
    }, [editor, toolbarEvents]);

    return (
        <div
            data-qa={qa}
            ref={wrapperRef}
            className={stickyCn.toolbar(
                {
                    withSettings: settingsVisible,
                    stickyActive: isStickyActive,
                    isSticky: stickyToolbar,
                },
                [className],
            )}
            data-layout={LAYOUT.STICKY_TOOLBAR}
        >
            <MemoizedFlexibleToolbar
                data={toolbarConfig}
                hiddenActions={hiddenActionsConfig}
                editor={toolbarEditor}
                events={toolbarEvents}
                focus={handleFocus}
                dotsTitle={dotsTitle}
                onAction={handleAction}
                display={toolbarDisplay}
                disableTooltip={mobile}
                disableHotkey={mobile}
                disablePreview={mobile}
            />
            {children}
        </div>
    );
}
