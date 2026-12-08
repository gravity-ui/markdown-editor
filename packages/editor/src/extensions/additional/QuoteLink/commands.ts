import {wrapIn} from 'prosemirror-commands';
import type {ResolvedPos} from 'prosemirror-model';
import type {Command} from 'prosemirror-state';
import {findWrapping} from 'prosemirror-transform';
// @ts-ignore // TODO: fix cjs build
import {findParentNodeOfTypeClosestToPos} from 'prosemirror-utils';

import type {ExtensionDeps} from '#core';
import {linkType} from 'src/extensions/markdown/Link/LinkSpecs';
import {allowsBlockAtCursor} from 'src/utils/schema';
import {get$Cursor} from 'src/utils/selection';

import '../../../types/spec';

import {addQuoteLinkPlaceholder} from './PlaceholderWidget/commands';
import {isQuoteLinkNode, quoteLinkType} from './QuoteLinkSpecs';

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

function allowsQuoteLinkAtCursor($cursor: ResolvedPos): boolean {
    const type = $cursor.parent.type;
    return (
        !type.spec.code &&
        (type.spec.complex !== 'leaf' || type.allowsMarkType(linkType(type.schema)))
    );
}

function getBlockRange($pos: ResolvedPos, depth?: number) {
    const {doc} = $pos;
    const $before = doc.resolve($pos.before(depth));
    const $after = doc.resolve($pos.after(depth));
    return $before.blockRange($after);
}

export const addQuoteLink =
    (deps: ExtensionDeps): Command =>
    (state, dispatch, view) => {
        const {selection, doc, schema} = state;
        const $cursor = get$Cursor(selection);
        if ($cursor && !allowsQuoteLinkAtCursor($cursor)) return false;

        const type = quoteLinkType(schema);
        const parent = findParentNodeOfTypeClosestToPos(selection.$from, type);
        const first = doc.firstChild;
        const hasTarget = parent
            ? selection.to <= selection.$from.end(parent.depth)
            : selection.from === 0 && first?.type === type && selection.to === first.nodeSize;
        return hasTarget && addQuoteLinkPlaceholder(deps)(state, dispatch, view);
    };
