import {toggleMark, wrapIn} from 'prosemirror-commands';
import type {ResolvedPos} from 'prosemirror-model';
import type {Command} from 'prosemirror-state';
import {findWrapping} from 'prosemirror-transform';

import type {ExtensionDeps} from '#core';
import {linkType} from 'src/extensions/markdown/Link/LinkSpecs';
import {tabType} from 'src/extensions/yfm/YfmTabs/const';
import {isTextSelection} from 'src/utils';
import {allowsBlockAtCursor} from 'src/utils/schema';

import '../../../types/spec';

import {addQuoteLinkPlaceholder} from './PlaceholderWidget/commands';
import {isQuoteLinkNode, quoteLinkType} from './QuoteLinkSpecs';

export const toggleQuote: Command = (state, dispatch) => {
    const {selection} = state;
    const qType = quoteLinkType(state.schema);
    if (!isTextSelection(selection) || !selection.$cursor) return wrapIn(qType)(state, dispatch);
    const {$cursor} = selection;
    const parentType = $cursor.parent.type;
    // A tab title wraps the whole tabs, and the link form does not open in code.
    if (parentType === tabType(state.schema) || parentType.spec.code) return false;
    let {depth} = $cursor;
    while (depth > 0) {
        const node = $cursor.node(depth);
        const nodeSpec = node.type.spec;
        if (!nodeSpec.complex || nodeSpec.complex === 'root') {
            const targetDepth = depth - 1;
            const range = getBlockRange($cursor, depth);
            let tr = state.tr;
            if (isQuoteLinkNode($cursor.node(targetDepth))) {
                tr = tr.lift(range!, targetDepth - 1).scrollIntoView();
                dispatch?.(tr);
            } else {
                if (!range || !allowsBlockAtCursor(selection, qType)) return false;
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

export const addQuoteLink =
    (deps: ExtensionDeps): Command =>
    (state, dispatch, view) =>
        toggleMark(linkType(state.schema))(state) &&
        addQuoteLinkPlaceholder(deps)(state, dispatch, view);
