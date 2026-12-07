import {
    type SelectionDirection,
    createFakeParagraph,
    findFakeParaPosClosestToPos,
    findFakeParaPosForTextSelection,
    get$Cursor,
    pType,
    removeNode,
} from '@gravity-ui/markdown-editor';
import {closeHistory} from '@gravity-ui/markdown-editor/pm/history.js';
import type {Node, NodeType, ResolvedPos, Schema} from '@gravity-ui/markdown-editor/pm/model.js';
import {
    type Command,
    type EditorState,
    NodeSelection,
    Selection,
    TextSelection,
    type Transaction,
} from '@gravity-ui/markdown-editor/pm/state.js';
import {
    type BannerBackground,
    type BannerDimensions,
    type BannerLayout,
    bannerBackground,
    bannerContentTokenName,
    bannerImageTokenName,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

import {dropNodeUploads, hasNodeUploads} from '../../plugins/NodeUploadPlugin';
import {changedAttrs} from '../../utils/attrs';
import {buttonNodeType, isButtonRow} from '../Button/ButtonSpecs';

import {bannerNodeType} from './BannerSpecs';
import {bannerButtonStyles} from './const';
import {type BannerPart, type FoundNode, type FoundParts, buttonSwitches, findParts} from './parts';
import {wasBannerSelected} from './plugins/BannerSelectionPlugin';

function bannerAt(state: EditorState, pos: number) {
    const node = state.doc.nodeAt(pos);
    return node?.type === bannerNodeType(state.schema) ? node : null;
}

export const insertBanner: Command = (state, dispatch) => {
    const $cursor = get$Cursor(state.selection);
    if ($cursor?.parent.type !== pType(state.schema)) return false;
    const type = bannerNodeType(state.schema);
    for (let depth = $cursor.depth - 1; depth > 0; depth--) {
        if ($cursor.node(depth).type === type) return false;
    }
    if (dispatch) {
        const {schema} = state;
        // The button node exists only with the `Button` extension.
        const button = buttonNodeType(schema)?.create(bannerButtonStyles[0]);
        const banner = type.create(null, [
            schema.nodes[bannerTitleTokenName].create(),
            schema.nodes[bannerContentTokenName].create(null, pType(schema).create()),
            ...(button ? [pType(schema).create(null, button)] : []),
            schema.nodes[bannerImageTokenName].create(),
        ]);
        const tr = state.tr.replaceSelectionWith(banner);
        let start = 0;
        tr.mapping.maps[tr.mapping.maps.length - 1].forEach((_from, _to, newFrom) => {
            start = newFrom;
        });
        // A split paragraph puts the replaced range inside its first half.
        const $start = tr.doc.resolve(start);
        const bannerPos = $start.nodeAfter?.type === type ? start : $start.after();
        // `+ 2` skips the opening tokens of the banner and of its title.
        dispatch(tr.setSelection(TextSelection.create(tr.doc, bannerPos + 2)).scrollIntoView());
    }
    return true;
};

export const setBannerDimension =
    <K extends keyof BannerDimensions>(pos: number, name: K, value: BannerDimensions[K]): Command =>
    (state, dispatch) => {
        const node = bannerAt(state, pos);
        if (!node) return false;
        if (dispatch && node.attrs[name] !== value) {
            dispatch(state.tr.setNodeAttribute(pos, name, value));
        }
        return true;
    };

/** Attributes that set the source of the background; a change of either drops a pending upload. */
export const bannerBackgroundSources = ['bg-image', 'bg-color'] as const;

export const setBannerBackground =
    (pos: number, background: Partial<BannerBackground>): Command =>
    (state, dispatch) => {
        const node = bannerAt(state, pos);
        if (!node) return false;
        if (dispatch) {
            const next = bannerBackground({...bannerBackground(node.attrs), ...background});
            const tr = state.tr;
            for (const [name, value] of changedAttrs(node.attrs, next)) {
                tr.setNodeAttribute(pos, name, value);
            }
            const changesSource = bannerBackgroundSources.some((name) => name in background);
            const cancelsUpload = changesSource && hasNodeUploads(state, pos);
            if (cancelsUpload) dropNodeUploads(tr, pos);
            if (tr.docChanged) {
                dispatch(closeHistory(tr));
            } else if (cancelsUpload) {
                dispatch(tr);
            }
        }
        return true;
    };

export const removeBanner =
    (pos: number): Command =>
    (state, dispatch) => {
        const node = bannerAt(state, pos);
        if (!node) return false;
        if (dispatch) removeNode({node, pos, tr: state.tr, dispatch});
        return true;
    };

export const bannerImageSources = ['src'] as const;

export const setBannerImage =
    (pos: number, src: string | null): Command =>
    (state, dispatch) => {
        const node = state.doc.nodeAt(pos);
        if (node?.type.name !== bannerImageTokenName) return false;
        if (dispatch && node.attrs.src !== src) {
            dispatch(closeHistory(state.tr.setNodeAttribute(pos, 'src', src)));
        }
        return true;
    };

type BannerEdit = (edit: {
    tr: Transaction;
    banner: Node;
    parts: FoundParts;
    session: BannerSession;
}) => boolean;

// A selection in a removed part moves out of the banner or onto its image,
// and either closes the toolbar.
function keepBannerSelected(tr: Transaction, banner: Node, pos: number) {
    const {selection} = tr;
    const end = tr.mapping.map(pos + banner.nodeSize);
    if (!(selection instanceof TextSelection) || selection.from <= pos || selection.to >= end) {
        tr.setSelection(NodeSelection.create(tr.doc, pos));
    }
}

/**
 * Edits the children of the banner at `pos` as one undo step; the banner stays selected.
 * Without `dispatch` the edit gets a copy of the session.
 */
const bannerCommand =
    (pos: number, session: BannerSession, edit: BannerEdit): Command =>
    (state, dispatch) => {
        const banner = bannerAt(state, pos);
        if (!banner) return false;
        const tr = state.tr;
        const kept = dispatch
            ? session
            : {removed: new Map(session.removed), buttons: [...session.buttons]};
        if (!edit({tr, banner, parts: findParts(banner, pos), session: kept})) return false;
        keepBannerSelected(tr, banner, pos);
        dispatch?.(closeHistory(tr));
        return true;
    };

const partTypeNames: Record<BannerPart, string> = {
    title: bannerTitleTokenName,
    content: bannerContentTokenName,
    image: bannerImageTokenName,
};

const partType = (schema: Schema, part: BannerPart) => schema.nodes[partTypeNames[part]];

const endOf = ({node, pos}: FoundNode) => pos + node.nodeSize;

const onlyParagraph = (banner: Node) =>
    banner.childCount === 1 && banner.firstChild?.type === pType(banner.type.schema)
        ? banner.firstChild
        : null;

/** A banner without parts holds one empty paragraph; the first part replaces it. */
function insertChild(
    tr: Transaction,
    banner: Node,
    pos: number,
    at: number,
    node: Node | readonly Node[],
) {
    const only = onlyParagraph(banner);
    if (only && !only.content.size) {
        tr.replaceWith(pos + 1, pos + 1 + only.nodeSize, node);
    } else {
        tr.insert(at, node);
    }
}

/** The banner keeps at least one child, so the last removed part leaves an empty paragraph. */
function removeChildren(tr: Transaction, banner: Node, pos: number, children: FoundNode[]) {
    if (children.length === banner.childCount) {
        tr.replaceWith(pos + 1, pos + banner.nodeSize - 1, pType(tr.doc.type.schema).create());
        return;
    }
    for (const {node, pos: from} of [...children].reverse()) {
        tr.delete(from, from + node.nodeSize);
    }
}

/** Text typed into a banner without parts becomes the part: the description, or the title when it is plain text. */
function partFromParagraph(part: BannerPart, paragraph: Node): Node | undefined {
    if (part === 'image' || !paragraph.childCount || isButtonRow(paragraph)) return undefined;
    const type = partType(paragraph.type.schema, part);
    if (part === 'content') return type.create(null, paragraph);
    return type.validContent(paragraph.content) ? type.create(null, paragraph.content) : undefined;
}

function partPos(banner: Node, pos: number, parts: FoundParts, part: BannerPart) {
    if (part === 'image') return pos + banner.nodeSize - 1;
    return part === 'content' && parts.title[0] ? endOf(parts.title[0]) : pos + 1;
}

export const isSpace = (node: Node | null | undefined): node is Node =>
    Boolean(node?.isText && !node.text?.trim());

/**
 * What the settings keep for one banner during the session. `removed` holds the parts and the
 * buttons turned off, a button under the index of its switch and the image that center alignment
 * turned off under `centered`; an entry stays after a restore, so the part also comes back after
 * an undo of the restore. `buttons` holds the switch of each button in the banner.
 */
export type BannerSession = {
    removed: Map<BannerPart | 'centered' | number, readonly Node[]>;
    buttons: number[];
};

export const createBannerSession = (): BannerSession => ({removed: new Map(), buttons: []});

export const toggleBannerPart = (
    pos: number,
    part: BannerPart,
    enabled: boolean,
    session: BannerSession,
): Command =>
    bannerCommand(pos, session, ({tr, banner, parts, session: {removed}}) => {
        const found = parts[part];
        if (found.length > 0 === enabled) return false;
        if (!enabled) {
            removed.set(
                part,
                found.map(({node}) => node),
            );
            removeChildren(tr, banner, pos, found);
            return true;
        }
        const restored = removed.get(part);
        const only = onlyParagraph(banner);
        const adopted = !restored && only && partFromParagraph(part, only);
        if (adopted) {
            tr.replaceWith(pos + 1, pos + banner.nodeSize - 1, adopted);
        } else {
            const node = restored ?? partType(tr.doc.type.schema, part).createAndFill();
            if (!node) return false;
            insertChild(tr, banner, pos, partPos(banner, pos, parts, part), node);
        }
        return true;
    });

/**
 * The horizontal alignment puts the text and the image side by side. A centered text leaves no
 * side for the image, so center alignment turns the image off, and another alignment turns
 * that image back on.
 */
function alignBannerImage(
    tr: Transaction,
    banner: Node,
    pos: number,
    center: boolean,
    {removed}: BannerSession,
) {
    const parts = findParts(banner, pos);
    const {image} = parts;
    const centered = removed.get('centered');
    if (center) {
        removed.set(
            'centered',
            image.map(({node}) => node),
        );
        if (image.length) removeChildren(tr, banner, pos, image);
    } else if (banner.attrs.halign === 'center' && centered?.length && !image.length) {
        insertChild(tr, banner, pos, partPos(banner, pos, parts, 'image'), centered);
        keepBannerSelected(tr, banner, pos);
    }
}

export const setBannerLayout =
    <K extends keyof BannerLayout>(
        pos: number,
        name: K,
        value: BannerLayout[K],
        session: BannerSession,
    ): Command =>
    (state, dispatch) => {
        const node = bannerAt(state, pos);
        if (!node) return false;
        if (dispatch && node.attrs[name] !== value) {
            const tr = state.tr.setNodeAttribute(pos, name, value);
            if (name === 'halign') alignBannerImage(tr, node, pos, value === 'center', session);
            dispatch(closeHistory(tr));
        }
        return true;
    };

/**
 * Turns the button of the switch `index` on or off; the other buttons stay in place. A button
 * goes between the buttons of the switches around it, or to a new row after the text, and is
 * turned off with the space that separates it; a row left without buttons is removed.
 */
export const toggleBannerButton = (
    pos: number,
    index: number,
    enabled: boolean,
    session: BannerSession,
): Command =>
    bannerCommand(pos, session, ({tr, banner, parts: {buttons, image}, session: kept}) => {
        const {schema} = tr.doc.type;
        const switches = buttonSwitches(buttons.length, kept.buttons);
        const at = switches.indexOf(index);
        if (enabled) {
            if (at >= 0 || index >= bannerButtonStyles.length || !buttonNodeType(schema)) {
                return false;
            }
            const button =
                kept.removed.get(index)?.[0] ??
                buttonNodeType(schema).create(bannerButtonStyles[index]);
            const before = switches.filter((item) => item < index).length;
            switches.splice(before, 0, index);
            const previous = buttons[before - 1];
            const next = buttons[before];
            if (previous) {
                tr.insert(endOf(previous), [schema.text(' '), button]);
            } else if (next) {
                tr.insert(next.pos, [button, schema.text(' ')]);
            } else {
                const row = pType(schema).create(null, button);
                insertChild(tr, banner, pos, image[0]?.pos ?? pos + banner.nodeSize - 1, row);
            }
        } else {
            const button = buttons[at];
            if (!button) return false;
            kept.removed.set(index, [button.node]);
            switches.splice(at, 1);
            if (buttons.some((item) => item !== button && item.row.pos === button.row.pos)) {
                const before = tr.doc.resolve(button.pos).nodeBefore;
                const after = tr.doc.resolve(endOf(button)).nodeAfter;
                if (isSpace(before)) {
                    tr.delete(button.pos - before.nodeSize, endOf(button));
                } else {
                    tr.delete(button.pos, endOf(button) + (isSpace(after) ? after.nodeSize : 0));
                }
            } else {
                removeChildren(tr, banner, pos, [button.row]);
            }
        }
        kept.buttons.splice(0, kept.buttons.length, ...switches);
        return true;
    });

/**
 * Backspace at the start of the banner removes the banner with all its content and leaves an
 * empty line with the cursor in its place, as a note leaves its title.
 */
export const removeBannerBackward: Command = (state, dispatch) => {
    const $cursor = get$Cursor(state.selection);
    if (!$cursor || $cursor.parentOffset) return false;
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

/** The position between the block of `$pos`, or its ancestor, and the next block in `dir`. */
function cutAt($pos: ResolvedPos, dir: -1 | 1) {
    for (let depth = $pos.depth - 1; depth >= 0; depth--) {
        const index = $pos.index(depth);
        if (dir < 0 ? index > 0 : index < $pos.node(depth).childCount - 1) {
            return $pos.doc.resolve(dir < 0 ? $pos.before(depth + 1) : $pos.after(depth + 1));
        }
    }
    return null;
}

/** The depth of the banner around `$pos`, at `from` or above, or 0. */
function bannerDepthOf($pos: ResolvedPos, type: NodeType, from = $pos.depth - 1) {
    let depth = from;
    while (depth > 0 && $pos.node(depth).type !== type) depth--;
    return depth;
}

const atEdge = ($pos: ResolvedPos, start: boolean) =>
    $pos.parentOffset === (start ? 0 : $pos.parent.content.size);

/**
 * Backspace (`dir` -1) and Delete (`dir` 1) at the edge of a banner part or of the banner move
 * the cursor to the nearest text in their direction and move no content; Delete right before
 * the banner selects it, as a note, and right before its image selects the image, as a button.
 * An empty line next to the banner is removed.
 */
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

/**
 * Backspace and Delete on a selected banner image remove its picture first, as its delete button;
 * the image stays selected, and the next press removes the empty image.
 */
export const clearBannerImage: Command = (state, dispatch) => {
    const {selection} = state;
    return (
        selection instanceof NodeSelection &&
        Boolean(selection.node.attrs.src) &&
        setBannerImage(selection.from, null)(state, dispatch)
    );
};

/**
 * The core tooltip turns a selected banner into a selection of all its text, which the default
 * commands only clear because the parts are isolating; Backspace and Delete remove such a banner,
 * as a note. Within one part a user makes the same selection, which counts only right after a
 * selected banner.
 */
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

/**
 * Option or Ctrl with an arrow moves the cursor natively and finds no text before the first banner
 * or after the last one; at the edge of a banner text it leaves the banner as a plain arrow.
 */
export const leaveBanner =
    (dir: SelectionDirection): Command =>
    (state, dispatch) => {
        const {selection} = state;
        const $cursor = selection instanceof TextSelection && selection.$cursor;
        if (!$cursor || !atEdge($cursor, dir === 'before')) return false;
        if (!bannerDepthOf($cursor, bannerNodeType(state.schema))) return false;
        const $pos = findFakeParaPosForTextSelection(selection, dir);
        if (!$pos) return false;
        dispatch?.(createFakeParagraph(state.tr, $pos, dir).scrollIntoView());
        return true;
    };

/**
 * An arrow key on a selected part of the banner moves to the nearest text, or out of the banner from
 * its first or last part; the core arrows stop after the part, inside the banner.
 */
export const leaveSelectedBannerPart =
    (dir: SelectionDirection): Command =>
    (state, dispatch) => {
        const {selection} = state;
        const {$from} = selection;
        if (
            !(selection instanceof NodeSelection) ||
            $from.parent.type !== bannerNodeType(state.schema)
        ) {
            return false;
        }
        const isEdge = $from.index() === (dir === 'before' ? 0 : $from.parent.childCount - 1);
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
