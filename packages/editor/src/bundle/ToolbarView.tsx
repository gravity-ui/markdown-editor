import {type ComponentProps, useCallback, useLayoutEffect, useMemo, useRef} from 'react';

import type {QAProps} from '@gravity-ui/uikit';

import {LAYOUT} from 'src/common/layout';
import {typedMemo} from 'src/common/react-utils/memo';
import {useSticky} from 'src/common/react-utils/useSticky';
import {
    FlexToolbar,
    type FlexToolbarProps,
    type ToolbarData,
    type ToolbarDisplay,
    type ToolbarItemData,
    ToolbarProvider,
} from 'src/common/toolbar';
import type {ClassNameProps} from 'src/common/utils/classname';
import {EventEmitter} from 'src/common/utils/event-emitter';

import {i18n} from '../i18n/menubar';

import type {EditorInt} from './Editor';
import {stickyCn} from './sticky';
import type {MarkdownEditorMode} from './types';

const MemoizedFlexibleToolbar = typedMemo(FlexToolbar);

type ToolbarProviderValue = NonNullable<ComponentProps<typeof ToolbarProvider>['value']>;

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

    const clickHandle = useCallback<NonNullable<FlexToolbarProps<T>['onClick']>>(
        (id, attrs) => editor.emit('toolbar-action', {id, attrs, editorMode}),
        [editor, editorMode],
    );

    const toolbarProviderValue = useMemo(
        () =>
            ({
                editor: toolbarEditor,
                eventBus: new EventEmitter<{update: null}>(),
            }) satisfies ToolbarProviderValue,
        [toolbarEditor],
    );

    const handleFocus = useCallback(() => {
        editor.focus();
    }, [editor]);

    useLayoutEffect(() => {
        const onRerender = () => {
            toolbarProviderValue.eventBus.emit('update', null);
        };

        editor.on('rerender-toolbar', onRerender);
        return () => {
            editor.off('rerender-toolbar', onRerender);
        };
    }, [editor, toolbarProviderValue]);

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
            <ToolbarProvider value={toolbarProviderValue}>
                <MemoizedFlexibleToolbar
                    data={toolbarConfig}
                    hiddenActions={hiddenActionsConfig}
                    editor={toolbarEditor}
                    focus={handleFocus}
                    dotsTitle={dotsTitle}
                    onClick={clickHandle}
                    display={toolbarDisplay}
                    disableTooltip={mobile}
                    disableHotkey={mobile}
                    disablePreview={mobile}
                />
            </ToolbarProvider>
            {children}
        </div>
    );
}
