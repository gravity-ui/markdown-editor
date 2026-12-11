import type {Command} from '@gravity-ui/markdown-editor/pm/state';
import type {ActionSpec} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {SharedStateKey} from '@gravity-ui/markdown-editor/wysiwyg/extensions';
import {pType} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {generateEntityId, get$Cursor} from '@gravity-ui/markdown-editor/wysiwyg/utils';

import {YfmPageConstructorConsts} from './YfmPageConstructorSpecs/const';
import {allowsBlockAtCursor} from './schema';
import type {YfmPageConstructorEntitySharedState} from './types';

const defaultYfmPageConstructorContent = [
    'blocks:',
    '  - type: "header-block"',
    '    title: "Title"',
    '    description: "Description"',
].join('\n');

const createYfmPageConstructor: Command = (state, dispatch) => {
    const $cursor = get$Cursor(state.selection);

    const type = YfmPageConstructorConsts.nodeType(state.schema);
    if (
        $cursor?.parent.type !== pType(state.schema) ||
        !allowsBlockAtCursor(state.selection, type)
    ) {
        return false;
    }

    const newEntityId = generateEntityId(YfmPageConstructorConsts.NodeName);
    const node = type.create({
        [YfmPageConstructorConsts.NodeAttrs.content]: defaultYfmPageConstructorContent,
        [YfmPageConstructorConsts.NodeAttrs.EntityId]: newEntityId,
    });

    if (dispatch) {
        const {tr} = state;
        const sharedKey = SharedStateKey.define<YfmPageConstructorEntitySharedState>({
            name: newEntityId,
        });

        tr.replaceSelectionWith(node);
        sharedKey.appendTransaction.set(tr, {editing: true});
        dispatch(tr.scrollIntoView());
    }

    return true;
};

export const addYfmPageConstructor: ActionSpec = {
    isActive() {
        return false;
    },
    isEnable(state) {
        return createYfmPageConstructor(state);
    },
    run(state, dispatch, view) {
        createYfmPageConstructor(state, dispatch, view);
    },
};
