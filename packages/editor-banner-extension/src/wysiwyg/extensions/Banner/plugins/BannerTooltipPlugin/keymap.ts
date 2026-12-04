import {isMac} from '@gravity-ui/markdown-editor';
import type {Keymap} from '@gravity-ui/markdown-editor/core';
import {chainCommands, deleteSelection} from '@gravity-ui/markdown-editor/pm/commands.js';
import type {Command} from '@gravity-ui/markdown-editor/pm/state.js';
import {bannerTitleTokenName} from '@gravity-ui/markdown-plugin-banner';

import {
    deleteCharAfterInButtonRow,
    deleteCharBeforeInButtonRow,
    selectButtonAfter,
    selectButtonBefore,
} from '../../../Button/commands';
import {crossBannerEdge, removeBannerBackward} from '../../commands';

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

const backspace = chainCommands(removeBannerBackward, crossBannerEdge(-1));
const deleteForward = crossBannerEdge(1);
// The Button extension handles the keys without a modifier.
const backspaceWithModifier = chainCommands(
    deleteSelection,
    backspace,
    selectButtonBefore,
    deleteCharBeforeInButtonRow,
);
const deleteWithModifier = chainCommands(
    deleteSelection,
    deleteForward,
    selectButtonAfter,
    deleteCharAfterInButtonRow,
);

/** Every key that deletes, so the browser never deletes across the edge of a part on its own. */
function deleteKeys(): Keymap {
    const keys: Keymap = {Backspace: backspace, Delete: deleteForward};
    for (const modifier of ['Shift-', 'Mod-', 'Alt-', 'Ctrl-', 'Ctrl-Alt-']) {
        keys[`${modifier}Backspace`] = backspaceWithModifier;
        keys[`${modifier}Delete`] = deleteWithModifier;
    }
    if (isMac()) {
        Object.assign(keys, {'Ctrl-h': backspaceWithModifier, 'Ctrl-d': deleteWithModifier});
    }
    return keys;
}

export const bannerKeymap = (): Keymap => ({
    Enter: ({selection: {$from, $to}}) =>
        $from.parent.type.name === bannerTitleTokenName && $from.sameParent($to),
    ...deleteKeys(),
    Tab: focusToolbar(false),
    'Shift-Tab': focusToolbar(true),
});
