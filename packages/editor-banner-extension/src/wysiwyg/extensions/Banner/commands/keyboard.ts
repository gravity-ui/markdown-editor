import type {NodeType, ResolvedPos} from '@gravity-ui/markdown-editor/pm/model';
import {
    type Command,
    NodeSelection,
    Selection,
    TextSelection,
} from '@gravity-ui/markdown-editor/pm/state';
import {
    type SelectionDirection,
    createFakeParagraph,
    findFakeParaPosClosestToPos,
    findFakeParaPosForTextSelection,
} from '@gravity-ui/markdown-editor/wysiwyg/extensions';
import {pType} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {get$Cursor} from '@gravity-ui/markdown-editor/wysiwyg/utils';
import {
    bannerActionsTokenName,
    bannerContentTokenName,
    bannerImageTokenName,
} from '@gravity-ui/markdown-plugin-banner';

import {bannerNodeType} from '../BannerSpecs';
import {wasBannerSelected} from '../plugins/BannerSelectionPlugin';

import {setBannerImage} from './settings';

export const removeBannerBackward: Command = (state, dispatch) => {
    const $cursor = get$Cursor(state.selection);
    if (!$cursor || $cursor.parentOffset || $cursor.parent.type.name === bannerActionsTokenName)
        return false;
    const {depth} = $cursor;
    const bannerDepth =
        $cursor.node(depth - 1).type.name === bannerContentTokenName ? depth - 2 : depth - 1;
    const banner = $cursor.node(bannerDepth);
    if (banner.type !== bannerNodeType(state.schema)) return false;
    for (let level = bannerDepth; level < depth; level++) {
        if ($cursor.index(level)) return false;
    }
    if (dispatch) {
        const from = $cursor.before(bannerDepth);
        const tr = state.tr.replaceWith(from, from + banner.nodeSize, pType(state.schema).create());
        dispatch(tr.setSelection(TextSelection.create(tr.doc, from + 1)).scrollIntoView());
    }
    return true;
};

function cutAt($pos: ResolvedPos, dir: -1 | 1) {
    for (let depth = $pos.depth - 1; depth >= 0; depth--) {
        const index = $pos.index(depth);
        if (dir < 0 ? index > 0 : index < $pos.node(depth).childCount - 1) {
            return $pos.doc.resolve(dir < 0 ? $pos.before(depth + 1) : $pos.after(depth + 1));
        }
    }
    return null;
}

function bannerDepthOf($pos: ResolvedPos, type: NodeType, from = $pos.depth - 1) {
    let depth = from;
    while (depth > 0 && $pos.node(depth).type !== type) depth--;
    return depth;
}

const atEdge = ($pos: ResolvedPos, start: boolean) =>
    $pos.parentOffset === (start ? 0 : $pos.parent.content.size);

export const crossBannerEdge =
    (dir: -1 | 1): Command =>
    (state, dispatch) => {
        const $cursor = get$Cursor(state.selection);
        if (!$cursor || !atEdge($cursor, dir < 0)) return false;
        const $cut = cutAt($cursor, dir);
        const type = bannerNodeType(state.schema);
        const bannerDepth = bannerDepthOf($cursor, type);
        const inside = bannerDepth > 0;
        // Within a part the default command joins the blocks.
        if (inside && $cut && $cut.depth > bannerDepth) return false;
        // Without a command the browser deletes on its own and joins the parts or the banners.
        if (!$cut) return inside;
        if (!inside && (dir < 0 ? $cut.nodeBefore : $cut.nodeAfter)?.type !== type) return false;
        if (dispatch) {
            const {tr} = state;
            const emptyLine =
                !inside && !$cursor.parent.content.size && $cut.depth === $cursor.depth - 1;
            if (emptyLine) tr.delete($cursor.before(), $cursor.after());
            const $pos = tr.doc.resolve(tr.mapping.map($cut.pos));
            const selection =
                dir > 0 && (!inside || $cut.nodeAfter?.type.name === bannerImageTokenName)
                    ? NodeSelection.create(tr.doc, $pos.pos)
                    : (Selection.findFrom($pos, dir, true) ?? Selection.near($pos, dir));
            dispatch(tr.setSelection(selection).scrollIntoView());
        }
        return true;
    };

export const clearBannerImage: Command = (state, dispatch) => {
    const {selection} = state;
    return (
        selection instanceof NodeSelection &&
        Boolean(selection.node.attrs.src) &&
        setBannerImage(selection.from, null)(state, dispatch)
    );
};

export const deleteSelectedBanner: Command = (state, dispatch) => {
    const {selection, doc} = state;
    if (!(selection instanceof TextSelection) || selection.empty) return false;
    const {$from, $to} = selection;
    const shared = $from.sharedDepth($to.pos);
    const depth = bannerDepthOf($from, bannerNodeType(state.schema), shared);
    if (!depth || (shared > depth && !wasBannerSelected(state))) return false;
    const first = Selection.findFrom(doc.resolve($from.start(depth)), 1, true);
    const last = Selection.findFrom(doc.resolve($from.end(depth)), -1, true);
    if (first?.from !== $from.pos || last?.to !== $to.pos) return false;
    if (dispatch) {
        const tr = state.tr.setSelection(NodeSelection.create(doc, $from.before(depth)));
        dispatch(tr.deleteSelection().scrollIntoView());
    }
    return true;
};

export const leaveBanner =
    (dir: SelectionDirection): Command =>
    (state, dispatch) => {
        const {selection} = state;
        const $cursor = selection instanceof TextSelection && selection.$cursor;
        if (!$cursor || !atEdge($cursor, dir === 'before')) return false;
        const depth = bannerDepthOf($cursor, bannerNodeType(state.schema));
        if (!depth) return false;
        const $pos = findFakeParaPosForTextSelection(selection, dir);
        if ($pos) {
            dispatch?.(createFakeParagraph(state.tr, $pos, dir).scrollIntoView());
            return true;
        }
        const direction = dir === 'before' ? -1 : 1;
        const cut = cutAt($cursor, direction);
        if (cut?.depth !== depth) return false;
        dispatch?.(state.tr.setSelection(Selection.near(cut, direction)).scrollIntoView());
        return true;
    };

export const leaveSelectedBannerPart =
    (dir: SelectionDirection): Command =>
    (state, dispatch) => {
        const {selection} = state;
        const {$from} = selection;
        if (!(selection instanceof NodeSelection)) return false;
        const part = $from.parent.type === bannerNodeType(state.schema);
        if (!part && $from.parent.type.name !== bannerActionsTokenName) return false;
        const isEdge =
            part && $from.index() === (dir === 'before' ? 0 : $from.parent.childCount - 1);
        const $gap = isEdge && findFakeParaPosClosestToPos($from, $from.depth, dir);
        const {tr} = state;
        if ($gap) {
            createFakeParagraph(tr, $gap, dir);
        } else {
            const next = Selection.findFrom(
                dir === 'before' ? $from : selection.$to,
                dir === 'before' ? -1 : 1,
            );
            if (!next) return false;
            tr.setSelection(next);
        }
        dispatch?.(tr.scrollIntoView());
        return true;
    };
