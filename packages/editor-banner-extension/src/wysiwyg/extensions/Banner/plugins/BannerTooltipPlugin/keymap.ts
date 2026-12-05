import {isMac} from '@gravity-ui/markdown-editor';
import type {Keymap} from '@gravity-ui/markdown-editor/core';
import {chainCommands, deleteSelection} from '@gravity-ui/markdown-editor/pm/commands.js';
import {type Command, NodeSelection} from '@gravity-ui/markdown-editor/pm/state.js';

import {
    deleteWordAfter,
    deleteWordBefore,
    selectButtonAfter,
    selectButtonBefore,
} from '../../../Button/commands';
import {bannerNodeType} from '../../BannerSpecs';
import {
    clearBannerImage,
    crossBannerEdge,
    deleteSelectedBanner,
    leaveBanner,
    leaveSelectedBannerPart,
    removeBannerBackward,
} from '../../commands';

import {bannerTitleToolbars} from './BannerTitleToolbar';
import {bannerToolbars} from './BannerToolbar';

const focusToolbar =
    (last: boolean): Command =>
    (_state, _dispatch, view) => {
        const toolbar = view && (bannerTitleToolbars.get(view) ?? bannerToolbars.get(view));
        if (!toolbar) return false;
        const buttons = toolbar.querySelectorAll('button');
        const button = buttons[last ? buttons.length - 1 : 0];
        if (!button) return false;
        button.focus();
        return true;
    };

const backspace = chainCommands(
    deleteSelectedBanner,
    clearBannerImage,
    removeBannerBackward,
    crossBannerEdge(-1),
);
const deleteForward = chainCommands(deleteSelectedBanner, clearBannerImage, crossBannerEdge(1));
// The Button extension handles the keys without a modifier.
const backspaceChar = chainCommands(backspace, deleteSelection, selectButtonBefore);
const deleteChar = chainCommands(deleteForward, deleteSelection, selectButtonAfter);
const backspaceWord = chainCommands(backspaceChar, deleteWordBefore);
const deleteWord = chainCommands(deleteChar, deleteWordAfter);

/** Every key that deletes, so the browser never deletes across the edge of a part on its own. */
function deleteKeys(): Keymap {
    // With these the keys remove one character, with the rest, a word or a line.
    const charModifiers = isMac() ? ['Shift-', 'Ctrl-'] : ['Shift-'];
    const keys: Keymap = {Backspace: backspace, Delete: deleteForward};
    for (const modifier of ['Mod-', 'Alt-', 'Ctrl-Alt-', ...charModifiers]) {
        const char = charModifiers.includes(modifier);
        keys[`${modifier}Backspace`] = char ? backspaceChar : backspaceWord;
        keys[`${modifier}Delete`] = char ? deleteChar : deleteWord;
    }
    if (isMac()) Object.assign(keys, {'Ctrl-h': backspaceChar, 'Ctrl-d': deleteChar});
    return keys;
}

/** Moves by words and paragraphs. */
function moveKeys(): Keymap {
    const modifier = isMac() ? 'Alt-' : 'Ctrl-';
    const keys: Keymap = {};
    for (const key of ['ArrowLeft', 'ArrowUp']) keys[modifier + key] = leaveBanner('before');
    for (const key of ['ArrowRight', 'ArrowDown']) keys[modifier + key] = leaveBanner('after');
    return keys;
}

/** Runs ahead of the core arrows. */
export const bannerArrowKeymap = (): Keymap => ({
    ArrowLeft: leaveSelectedBannerPart('before'),
    ArrowUp: leaveSelectedBannerPart('before'),
    ArrowRight: leaveSelectedBannerPart('after'),
    ArrowDown: leaveSelectedBannerPart('after'),
});

// On a child of the banner the core Enter adds a part: it splits the child, splits the banner
// from an empty one, or adds a paragraph next to a selected one. A selected button lies deeper
// and opens its settings.
const keepBannerParts: Command = ({selection, schema}) => {
    const {$from, $to} = selection;
    if (!$from.sameParent($to)) return false;
    const banner = bannerNodeType(schema);
    if (selection instanceof NodeSelection) return $from.parent.type === banner;
    return $from.depth > 0 && $from.node(-1).type === banner;
};

export const bannerKeymap = (): Keymap => ({
    Enter: keepBannerParts,
    ...deleteKeys(),
    ...moveKeys(),
    Tab: focusToolbar(false),
    'Shift-Tab': focusToolbar(true),
});
