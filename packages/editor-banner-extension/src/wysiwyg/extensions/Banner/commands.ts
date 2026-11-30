import {get$Cursor, pType, removeNode} from '@gravity-ui/markdown-editor';
import {closeHistory} from '@gravity-ui/markdown-editor/pm/history.js';
import type {Node, Schema} from '@gravity-ui/markdown-editor/pm/model.js';
import {
    type Command,
    type EditorState,
    NodeSelection,
    TextSelection,
    type Transaction,
} from '@gravity-ui/markdown-editor/pm/state.js';
import {
    type BannerBackground,
    type BannerDimensions,
    bannerBackground,
    bannerContentTokenName,
    bannerImageTokenName,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

import {i18n} from '../../../i18n';
import {dropNodeUploads, hasNodeUploads} from '../../plugins/NodeUploadPlugin';
import {changedAttrs} from '../../utils/attrs';
import {ButtonNodeAttr, buttonNodeType, isButtonRow} from '../Button/ButtonSpecs';

import {bannerNodeType} from './BannerSpecs';
import {bannerButtonStyles} from './const';
import {type BannerPart, type FoundNode, type FoundParts, findParts} from './parts';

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
        const tr = state.tr.replaceSelectionWith(type.createAndFill()!);
        let start = 0;
        tr.mapping.maps[tr.mapping.maps.length - 1].forEach((_from, _to, newFrom) => {
            start = newFrom;
        });
        // A split paragraph puts the replaced range inside its first half.
        const $start = tr.doc.resolve(start);
        const bannerPos = $start.nodeAfter?.type === type ? start : $start.after();
        // `+ 2` skips the opening tokens of the banner and of its paragraph.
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

type BannerEdit = (edit: {tr: Transaction; banner: Node; parts: FoundParts}) => boolean;

/** Edits the children of the banner at `pos` as one undo step; the banner stays selected. */
const bannerCommand =
    (pos: number, edit: BannerEdit): Command =>
    (state, dispatch) => {
        const banner = bannerAt(state, pos);
        if (!banner) return false;
        const tr = state.tr;
        if (!edit({tr, banner, parts: findParts(banner, pos)})) return false;
        // A selection in a removed part moves out of the banner or onto its image,
        // and either closes the toolbar.
        const {selection} = tr;
        const end = pos + tr.doc.nodeAt(pos)!.nodeSize;
        if (!(selection instanceof TextSelection) || selection.from <= pos || selection.to >= end) {
            tr.setSelection(NodeSelection.create(tr.doc, pos));
        }
        dispatch?.(closeHistory(tr));
        return true;
    };

const partType = (schema: Schema, part: BannerPart) =>
    schema.nodes[part === 'title' ? bannerTitleTokenName : bannerContentTokenName];

const endOf = ({node, pos}: FoundNode) => pos + node.nodeSize;

const onlyParagraph = (banner: Node) =>
    banner.childCount === 1 && banner.firstChild?.type === pType(banner.type.schema)
        ? banner.firstChild
        : null;

/** A new banner holds one empty paragraph; the first part replaces it. */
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

/** Text typed into a new banner becomes the part: the description, or the title when it is plain text. */
function partFromParagraph(part: BannerPart, paragraph: Node): Node | undefined {
    if (!paragraph.childCount || isButtonRow(paragraph)) return undefined;
    const {schema} = paragraph.type;
    const type = partType(schema, part);
    if (part === 'content') return type.create(null, paragraph);
    let plain = true;
    paragraph.forEach((child) => {
        plain &&= child.isText;
    });
    return plain ? type.create(null, schema.text(paragraph.textContent)) : undefined;
}

// The buttons go after the text, before the image.
function buttonRowPos(banner: Node, pos: number) {
    let at = pos + banner.nodeSize - 1;
    banner.forEach((node, offset) => {
        if (node.type.name === bannerImageTokenName) at = Math.min(at, pos + 1 + offset);
    });
    return at;
}

const isSpace = (node: Node | null | undefined): node is Node =>
    Boolean(node?.isText && !node.text?.trim());

/** Adds or removes the title or the description; `restored` brings back removed nodes. */
export const setBannerPart = (
    pos: number,
    part: BannerPart,
    enabled: boolean,
    restored?: readonly Node[],
): Command =>
    bannerCommand(pos, ({tr, banner, parts}) => {
        if (parts[part].length > 0 === enabled) return false;
        if (!enabled) {
            removeChildren(tr, banner, pos, parts[part]);
            return true;
        }
        const only = onlyParagraph(banner);
        const adopted = !restored && only && partFromParagraph(part, only);
        if (adopted) {
            tr.replaceWith(pos + 1, pos + banner.nodeSize - 1, adopted);
            return true;
        }
        const node = restored ?? partType(tr.doc.type.schema, part).createAndFill()!;
        // The title goes first, the description after the title.
        const at = part === 'content' && parts.title[0] ? endOf(parts.title[0]) : pos + 1;
        insertChild(tr, banner, pos, at, node);
        return true;
    });

/**
 * The parts removed by the settings of each banner, to bring them back with their text.
 * An entry stays after a restore, so the text also comes back after an undo of the restore.
 */
export type RemovedParts = Map<BannerPart, readonly Node[]>;

export const toggleBannerPart =
    (pos: number, part: BannerPart, enabled: boolean, removed: RemovedParts): Command =>
    (state, dispatch, view) => {
        const banner = bannerAt(state, pos);
        if (!banner) return false;
        const found = findParts(banner, pos)[part].map(({node}) => node);
        if (!setBannerPart(pos, part, enabled, removed.get(part))(state, dispatch, view)) {
            return false;
        }
        if (dispatch && !enabled) removed.set(part, found);
        return true;
    };

/** Adds the next button: to the last row of buttons after a space, or as a new row after the text. */
export const addBannerButton = (pos: number): Command =>
    bannerCommand(pos, ({tr, banner, parts}) => {
        const {buttons} = parts;
        const {schema} = tr.doc.type;
        if (buttons.length >= bannerButtonStyles.length) return false;
        const button = buttonNodeType(schema).create({
            ...bannerButtonStyles[buttons.length],
            [ButtonNodeAttr.Label]: i18n('button-placeholder'),
        });
        const last = buttons[buttons.length - 1];
        if (last) {
            const gap = isSpace(last.row.node.lastChild) ? [] : [schema.text(' ')];
            tr.insert(endOf(last.row) - 1, [...gap, button]);
        } else {
            insertChild(
                tr,
                banner,
                pos,
                buttonRowPos(banner, pos),
                pType(schema).create(null, button),
            );
        }
        return true;
    });

/** Removes the last button and the space before it; a row without buttons goes too. */
export const removeBannerButton = (pos: number): Command =>
    bannerCommand(pos, ({tr, banner, parts: {buttons}}) => {
        const last = buttons[buttons.length - 1];
        if (!last) return false;
        if (buttons.some((item) => item !== last && item.row.pos === last.row.pos)) {
            const before = tr.doc.resolve(last.pos).nodeBefore;
            const gap = isSpace(before) ? before.nodeSize : 0;
            tr.delete(last.pos - gap, endOf(last));
        } else {
            removeChildren(tr, banner, pos, [last.row]);
        }
        return true;
    });
