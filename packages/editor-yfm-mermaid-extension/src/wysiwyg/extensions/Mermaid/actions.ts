import {SharedStateKey} from '@gravity-ui/markdown-editor/_/wysiwyg/extensions/behavior/SharedState/utils.js';
import {generateEntityId} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/entity-id.js';
import {allowsBlockAtCursor} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/schema.js';
import type {ActionSpec} from '@gravity-ui/markdown-editor/core';
import type {EditorState} from '@gravity-ui/markdown-editor/pm/state';

import {MermaidConsts} from './MermaidSpecs/const';
import type {MermaidEntitySharedState} from './types';

const canAddMermaid = (state: EditorState) =>
    state.selection.empty &&
    allowsBlockAtCursor(state.selection, MermaidConsts.nodeType(state.schema));

export const addMermaid: ActionSpec = {
    isEnable: canAddMermaid,
    run(state, dispatch, _view) {
        if (!canAddMermaid(state)) return;

        const newEntityId = generateEntityId(MermaidConsts.NodeName);
        const sharedKey = SharedStateKey.define<MermaidEntitySharedState>({name: newEntityId});

        const tr = state.tr.insert(
            state.selection.from,
            MermaidConsts.nodeType(state.schema).create({
                [MermaidConsts.NodeAttrs.content]: [
                    'sequenceDiagram',
                    '\tAlice->>Bob: Hi Bob',
                    '\tBob->>Alice: Hi Alice',
                ].join('\n'),
                [MermaidConsts.NodeAttrs.newCreated]: true,
                [MermaidConsts.NodeAttrs.EntityId]: newEntityId,
            }),
        );

        sharedKey.appendTransaction.set(tr, {editing: true});

        dispatch(tr);
    },
};
