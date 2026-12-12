import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';

import {CircleInfo, TrashBin} from '@gravity-ui/icons';

import type {Node} from '#pm/model';
import type {Transaction} from '#pm/state';
import type {EditorView} from '#pm/view';
import {typedMemo} from 'src/common/react-utils/memo';
import {Toolbar, type ToolbarData, ToolbarDataType, type ToolbarEvents} from 'src/common/toolbar';
import {toolbarLabel} from 'src/common/toolbar/labels';
import {EventEmitter} from 'src/common/utils/event-emitter';
import {i18n} from 'src/i18n/yfm-note';
import {removeNode} from 'src/wysiwyg/utils/remove-node';

import {NoteAttrs} from '../../const';

import './YfmNoteToolbar.scss';

const ToolbarMemoized = typedMemo(Toolbar);

enum YfmNoteType {
    tip = 'tip',
    info = 'info',
    warning = 'warning',
    alert = 'alert',
}

const isEnable = () => true;

const changeType: (
    type: YfmNoteType,
) => (params: {
    node: Node;
    pos: number;
    dispatch: EditorView['dispatch'];
    tr: Transaction;
}) => void =
    (type) =>
    ({node, pos, dispatch, tr}) => {
        dispatch(
            tr.setNodeMarkup(pos, null, {
                ...node.attrs,
                [NoteAttrs.Class]: `yfm-note yfm-accent-${type}`,
                [NoteAttrs.Type]: type,
            }),
        );
    };

export type YfmNoteToolbarProps = {
    node: Node;
    pos: number;
    editorView: EditorView;
};

export function YfmNoteToolbar({pos, node, editorView}: YfmNoteToolbarProps) {
    const note = useRef({node, pos});
    const [toolbarEvents] = useState(() => new EventEmitter<ToolbarEvents>());

    useLayoutEffect(() => {
        note.current = {node, pos};
    }, [node, pos]);

    useEffect(() => {
        toolbarEvents.emit('update', null);
    }, [toolbarEvents, node, pos]);

    const onFocus = useCallback(() => {
        editorView.focus();
    }, [editorView]);

    const toolbarData = useMemo<ToolbarData<EditorView>>(() => {
        return [
            [YfmNoteType.info, YfmNoteType.tip, YfmNoteType.warning, YfmNoteType.alert].map(
                (type) => ({
                    id: `note-type-${type}`,
                    icon: {data: CircleInfo},
                    title: toolbarLabel(i18n, type),
                    type: ToolbarDataType.SingleButton,
                    isActive: () => note.current.node.attrs[NoteAttrs.Type] === type,
                    isEnable,
                    exec: (view) =>
                        changeType(type)({
                            ...note.current,
                            tr: view.state.tr,
                            dispatch: view.dispatch,
                        }),
                }),
            ),
            [
                {
                    id: 'note-remove',
                    icon: {data: TrashBin},
                    title: toolbarLabel(i18n, 'remove'),
                    type: ToolbarDataType.SingleButton,
                    theme: 'danger',
                    isActive: () => false,
                    isEnable,
                    exec: (view) =>
                        removeNode({
                            ...note.current,
                            tr: view.state.tr,
                            dispatch: view.dispatch,
                        }),
                },
            ],
        ];
    }, []);

    return (
        <ToolbarMemoized
            editor={editorView}
            events={toolbarEvents}
            focus={onFocus}
            // the yfm class allows to access css variables
            // https://github.com/diplodoc-platform/transform/blob/master/src/scss/_common.scss#L17
            className="yfm g-md-yfm-note-toolbar"
            qa="g-md-toolbar-yfm-note"
            data={toolbarData}
        />
    );
}
