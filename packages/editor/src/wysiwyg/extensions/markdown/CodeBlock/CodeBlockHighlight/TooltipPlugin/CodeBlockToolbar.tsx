import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';

import {
    ListOl as LineNumbersIcon,
    TrashBin as RemoveIcon,
    ArrowUturnCwLeft as WrappingIcon,
} from '@gravity-ui/icons';
import {ClipboardButton, type SelectOptionProps} from '@gravity-ui/uikit';

import type {Node} from '#pm/model';
import type {EditorView} from '#pm/view';
import {typedMemo} from 'src/common/react-utils/memo';
import {
    Toolbar,
    type ToolbarBaseProps,
    type ToolbarData,
    ToolbarDataType,
    type ToolbarEvents,
    type ToolbarGroupItemData,
} from 'src/common/toolbar';
import {toolbarLabel} from 'src/common/toolbar/labels';
import {cn} from 'src/common/utils/classname';
import {EventEmitter} from 'src/common/utils/event-emitter';
import {isTruthy} from 'src/common/utils/truthy';
import {i18n} from 'src/i18n/codeblock';
import {removeNode} from 'src/wysiwyg/utils/remove-node';

import {CodeBlockNodeAttr} from '../../CodeBlockSpecs';
import {isNodeHasLineWrapping} from '../plugins/codeBlockLineWrappingPlugin';

import {CodeLangSelect, type CodeLangSelectProps} from './CodeLangSelect';
import {isLineNumbersVisible, toggleLineNumbers, toggleLineWrapping} from './utils';

const bToolbar = cn('code-block-toolbar');
const ToolbarMemoized = typedMemo(Toolbar);

type CodeToolbarProps = ToolbarBaseProps<EditorView>;
type LanguageItemProps = {options?: CodeLangSelectProps};
type CopyItemProps = {copyText?: () => string};

export type CodeBlockToolbarProps = {
    node: Node;
    pos: number;
    editorView: EditorView;
    langItems: SelectOptionProps[];
    mapping: Record<string, string>;
    showCodeWrapping: boolean;
    showLineNumbers: boolean;
    rerenderTooltip?: () => void;
};

export function CodeBlockToolbar({
    node,
    pos,
    editorView,
    langItems,
    mapping,
    showCodeWrapping,
    showLineNumbers,
    rerenderTooltip,
}: CodeBlockToolbarProps) {
    const codeBlock = useRef({node, pos});
    const lang: string = node.attrs[CodeBlockNodeAttr.Lang];
    const hasLineWrapping = showCodeWrapping && isNodeHasLineWrapping(editorView.state, pos);
    const [toolbarEvents] = useState(() => new EventEmitter<ToolbarEvents>());

    useLayoutEffect(() => {
        codeBlock.current = {node, pos};
    }, [node, pos]);

    useEffect(() => {
        toolbarEvents.emit('update', null);
    }, [toolbarEvents, node, pos, hasLineWrapping]);

    const onFocus = useCallback(() => {
        editorView.focus();
    }, [editorView]);
    const onLangChange = useCallback(
        (value: string) => {
            editorView.dispatch(
                editorView.state.tr.setNodeAttribute(
                    codeBlock.current.pos,
                    CodeBlockNodeAttr.Lang,
                    value,
                ),
            );
        },
        [editorView],
    );

    const toolbarData = useMemo<ToolbarData<EditorView>>(() => {
        return [
            [
                langItems.length > 0 &&
                    ({
                        id: 'code-block-type',
                        type: ToolbarDataType.ReactComponent,
                        component: LanguageItem,
                        props: {
                            options: {
                                lang,
                                selectItems: langItems,
                                mapping,
                                onChange: onLangChange,
                            },
                        } satisfies LanguageItemProps,
                        width: 28,
                    } satisfies ToolbarGroupItemData<EditorView>),
                showCodeWrapping &&
                    ({
                        id: 'code-block-wrapping',
                        icon: {data: WrappingIcon},
                        title: toolbarLabel(i18n, 'code_wrapping'),
                        type: ToolbarDataType.SingleButton,
                        isActive: (view) =>
                            isNodeHasLineWrapping(view.state, codeBlock.current.pos),
                        isEnable: () => true,
                        exec: (view) => {
                            toggleLineWrapping({
                                ...codeBlock.current,
                                state: view.state,
                                dispatch: view.dispatch,
                            });
                            // The tooltip does not rerender when only decorations change.
                            rerenderTooltip?.();
                        },
                    } satisfies ToolbarGroupItemData<EditorView>),
                showLineNumbers &&
                    ({
                        id: 'code-block-linenumbers',
                        icon: {data: LineNumbersIcon},
                        title: toolbarLabel(i18n, 'show_line_numbers'),
                        type: ToolbarDataType.SingleButton,
                        isActive: () => isLineNumbersVisible(codeBlock.current.node),
                        isEnable: () => true,
                        exec: (view) => {
                            toggleLineNumbers({
                                ...codeBlock.current,
                                state: view.state,
                                dispatch: view.dispatch,
                            });
                        },
                    } satisfies ToolbarGroupItemData<EditorView>),
                {
                    id: 'code-block-copy',
                    type: ToolbarDataType.ReactComponent,
                    width: 28,
                    component: CopyItem,
                    props: {
                        copyText: () => codeBlock.current.node.textContent,
                    } satisfies CopyItemProps,
                } satisfies ToolbarGroupItemData<EditorView>,
            ].filter(isTruthy),
            [
                {
                    id: 'code-block-remove',
                    icon: {data: RemoveIcon},
                    title: toolbarLabel(i18n, 'remove'),
                    theme: 'danger',
                    type: ToolbarDataType.SingleButton,
                    isActive: () => false,
                    isEnable: () => true,
                    exec: (view) =>
                        removeNode({
                            ...codeBlock.current,
                            tr: view.state.tr,
                            dispatch: view.dispatch,
                        }),
                },
            ],
        ];
    }, [
        lang,
        langItems,
        mapping,
        onLangChange,
        rerenderTooltip,
        showCodeWrapping,
        showLineNumbers,
    ]);

    return (
        <ToolbarMemoized
            editor={editorView}
            events={toolbarEvents}
            focus={onFocus}
            className={bToolbar()}
            data={toolbarData}
        />
    );
}

function LanguageItem({options}: CodeToolbarProps & LanguageItemProps) {
    return options ? <CodeLangSelect {...options} /> : null;
}

function CopyItem({copyText}: CodeToolbarProps & CopyItemProps) {
    return <ClipboardButton text={copyText ?? ''} />;
}
