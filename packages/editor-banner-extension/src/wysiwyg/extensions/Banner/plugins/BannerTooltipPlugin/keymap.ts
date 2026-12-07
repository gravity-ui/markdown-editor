import {type SelectionDirection, isMac} from '@gravity-ui/markdown-editor';
import type {Keymap} from '@gravity-ui/markdown-editor/core';
import {chainCommands, deleteSelection} from '@gravity-ui/markdown-editor/pm/commands.js';
import {type Command, NodeSelection} from '@gravity-ui/markdown-editor/pm/state.js';
import {bannerImageTokenName} from '@gravity-ui/markdown-plugin-banner';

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
import {bannerSessionOf} from './utils';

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

/** An image removed with a key is not kept: its switch then adds an empty image. */
const removeBannerImage: Command = (state, dispatch, view) => {
    const {selection} = state;
    if (
        !(selection instanceof NodeSelection) ||
        selection.node.type.name !== bannerImageTokenName ||
        selection.$from.parent.type !== bannerNodeType(state.schema)
    ) {
        return false;
    }
    if (dispatch) {
        const banner = view?.nodeDOM(selection.$from.before());
        if (banner instanceof HTMLElement) bannerSessionOf(banner).removed.delete('image');
        dispatch(state.tr.deleteSelection().scrollIntoView());
    }
    return true;
};

const backspace = chainCommands(
    deleteSelectedBanner,
    clearBannerImage,
    removeBannerImage,
    removeBannerBackward,
    crossBannerEdge(-1),
);
const deleteForward = chainCommands(
    deleteSelectedBanner,
    clearBannerImage,
    removeBannerImage,
    crossBannerEdge(1),
);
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

const arrowKeys = (modifier: string, leave: (dir: SelectionDirection) => Command): Keymap => ({
    [`${modifier}ArrowLeft`]: leave('before'),
    [`${modifier}ArrowUp`]: leave('before'),
    [`${modifier}ArrowRight`]: leave('after'),
    [`${modifier}ArrowDown`]: leave('after'),
});

/** Runs ahead of the core arrows. */
export const bannerArrowKeymap = () => arrowKeys('', leaveSelectedBannerPart);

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
    // Moves by words and paragraphs.
    ...arrowKeys(isMac() ? 'Alt-' : 'Ctrl-', leaveBanner),
    Tab: focusToolbar(false),
    'Shift-Tab': focusToolbar(true),
});
