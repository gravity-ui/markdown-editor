import {allowsBlockAtCursor} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/schema.js';
import {get$Cursor} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/selection.js';
import {wrapIn} from '@gravity-ui/markdown-editor/pm/commands.js';
import type {ResolvedPos} from '@gravity-ui/markdown-editor/pm/model.js';
import type {Command} from '@gravity-ui/markdown-editor/pm/state.js';
import {findWrapping} from '@gravity-ui/markdown-editor/pm/transform.js';

import {isQuoteLinkNode, quoteLinkType} from '../QuoteLinkSpecs/const';

import {allowsQuoteLinkAtCursor} from './allowsQuoteLinkAtCursor';

export const toggleQuote: Command = (state, dispatch) => {
    const {selection} = state;
    const qType = quoteLinkType(state.schema);
    const $cursor = get$Cursor(selection);
    if (!$cursor) return wrapIn(qType)(state, dispatch);
    if (!allowsQuoteLinkAtCursor($cursor)) return false;
    let {depth} = $cursor;
    while (depth > 0) {
        const node = $cursor.node(depth);
        const nodeSpec = node.type.spec;
        if (!nodeSpec.complex || nodeSpec.complex === 'root') {
            const targetDepth = depth - 1;
            const range = getBlockRange($cursor, depth);
            if (!range) return false;
            let tr = state.tr;
            if (isQuoteLinkNode($cursor.node(targetDepth))) {
                tr = tr.lift(range, targetDepth - 1).scrollIntoView();
                dispatch?.(tr);
            } else {
                if (!allowsBlockAtCursor(selection, qType)) return false;
                const wrapping = findWrapping(range, qType);
                if (!wrapping) return false;
                tr = tr.wrap(range, wrapping).scrollIntoView();
                dispatch?.(tr);
            }

            return true;
        }
        depth--;
    }

    return false;
};

function getBlockRange($pos: ResolvedPos, depth?: number) {
    const {doc} = $pos;
    const $before = doc.resolve($pos.before(depth));
    const $after = doc.resolve($pos.after(depth));
    return $before.blockRange($after);
}
