import type {ActionSpec} from '#core';
import type {EditorState} from '#pm/state';
import {SharedStateKey} from 'src/extensions/behavior/SharedState';
import {generateEntityId} from 'src/utils/entity-id';
import {allowsBlockAtCursor} from 'src/utils/schema';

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
