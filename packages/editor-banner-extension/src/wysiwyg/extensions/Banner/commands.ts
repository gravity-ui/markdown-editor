import {closeHistory} from '@gravity-ui/markdown-editor/pm/history';
import type {Node, Schema} from '@gravity-ui/markdown-editor/pm/model';
import {
    type Command,
    NodeSelection,
    TextSelection,
    type Transaction,
} from '@gravity-ui/markdown-editor/pm/state';
import {pType} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {
    type BannerLayout,
    bannerActionsTokenName,
    bannerContentTokenName,
    bannerImageTokenName,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

import {buttonNodeType} from '../Button/ButtonSpecs';

import {bannerAt} from './commands/banner';
import {bannerButtonStyles} from './const';
import {type BannerPart, type FoundNode, type FoundParts, buttonSwitches, findParts} from './parts';
import {type BannerSession, editBannerSession} from './plugins/bannerSessionPlugin';

export {insertBanner, removeBanner} from './commands/banner';
export * from './commands/keyboard';
export * from './commands/settings';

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
 */
const bannerCommand =
    (pos: number, edit: BannerEdit): Command =>
    (state, dispatch) => {
        const banner = bannerAt(state, pos);
        if (!banner) return false;
        const tr = state.tr;
        const session = editBannerSession(state, tr, pos);
        if (!edit({tr, banner, parts: findParts(banner, pos), session})) return false;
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
    if (part === 'image' || !paragraph.childCount) return undefined;
    const type = partType(paragraph.type.schema, part);
    if (part === 'content') return type.create(null, paragraph);
    return type.validContent(paragraph.content) ? type.create(null, paragraph.content) : undefined;
}

function partPos(banner: Node, pos: number, parts: FoundParts, part: BannerPart) {
    if (part === 'image') return pos + banner.nodeSize - 1;
    return part === 'content' && parts.title[0] ? endOf(parts.title[0]) : pos + 1;
}

export const toggleBannerPart = (pos: number, part: BannerPart, enabled: boolean): Command =>
    bannerCommand(pos, ({tr, banner, parts, session: {removed}}) => {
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
    <K extends keyof BannerLayout>(pos: number, name: K, value: BannerLayout[K]): Command =>
    (state, dispatch) => {
        const node = bannerAt(state, pos);
        if (!node) return false;
        if (dispatch && node.attrs[name] !== value) {
            const tr = state.tr.setNodeAttribute(pos, name, value);
            if (name === 'halign') {
                const session = editBannerSession(state, tr, pos);
                alignBannerImage(tr, node, pos, value === 'center', session);
            }
            dispatch(closeHistory(tr));
        }
        return true;
    };

/**
 * Turns the button of the switch `index` on or off; the other buttons stay in place. A button
 * goes between the buttons of the switches around it, or to new actions after the text;
 * actions left without buttons are removed.
 */
export const toggleBannerButton = (pos: number, index: number, enabled: boolean): Command =>
    bannerCommand(pos, ({tr, banner, parts: {actions, buttons, image}, session: kept}) => {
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
            if (actions[0]) {
                tr.insert(buttons[before]?.pos ?? endOf(actions[0]) - 1, button);
            } else {
                const node = schema.nodes[bannerActionsTokenName].create(null, button);
                insertChild(tr, banner, pos, image[0]?.pos ?? pos + banner.nodeSize - 1, node);
            }
        } else {
            const button = buttons[at];
            if (!button) return false;
            kept.removed.set(index, [button.node]);
            switches.splice(at, 1);
            if (buttons.length > 1) tr.delete(button.pos, endOf(button));
            else removeChildren(tr, banner, pos, actions);
        }
        kept.buttons.splice(0, kept.buttons.length, ...switches);
        return true;
    });
