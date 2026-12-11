import {SharedStateKey} from '@gravity-ui/markdown-editor/_/wysiwyg/extensions/behavior/SharedState/utils.js';
import type {EditorState} from '@gravity-ui/markdown-editor/pm/state';
import type {ActionSpec} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {allowsBlockAtCursor, generateEntityId} from '@gravity-ui/markdown-editor/wysiwyg/utils';

import {YfmHtmlBlockConsts, yfmHtmlBlockNodeType} from './YfmHtmlBlockSpecs/const';
import type {YfmHtmlBlockEntitySharedState} from './types';

const canAddYfmHtmlBlock = (state: EditorState) =>
    state.selection.empty &&
    allowsBlockAtCursor(state.selection, yfmHtmlBlockNodeType(state.schema));

export const addYfmHtmlBlock: ActionSpec = {
    isEnable: canAddYfmHtmlBlock,
    run(state, dispatch, _view) {
        if (!canAddYfmHtmlBlock(state)) return;

        const entityId = generateEntityId(YfmHtmlBlockConsts.NodeName);
        const sharedKey = SharedStateKey.define<YfmHtmlBlockEntitySharedState>({name: entityId});

        const tr = state.tr.insert(
            state.selection.from,
            yfmHtmlBlockNodeType(state.schema).create({
                [YfmHtmlBlockConsts.NodeAttrs.srcdoc]: '\n',
                [YfmHtmlBlockConsts.NodeAttrs.newCreated]: true,
                [YfmHtmlBlockConsts.NodeAttrs.EntityId]: entityId,
            }),
        );

        sharedKey.appendTransaction.set(tr, {editing: true});

        dispatch(tr);
    },
};
