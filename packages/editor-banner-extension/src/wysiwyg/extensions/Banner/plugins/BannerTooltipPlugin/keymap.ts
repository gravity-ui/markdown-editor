import {get$Cursor} from '@gravity-ui/markdown-editor';
import type {Keymap} from '@gravity-ui/markdown-editor/core';
import {chainCommands} from '@gravity-ui/markdown-editor/pm/commands.js';
import type {Command} from '@gravity-ui/markdown-editor/pm/state.js';
import {bannerTitleTokenName} from '@gravity-ui/markdown-plugin-banner';

import {backToBannerTitle, forwardToBannerContent, removeBannerBackward} from '../../commands';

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

export const bannerKeymap = (): Keymap => ({
    Enter: ({selection: {$from, $to}}) =>
        $from.parent.type.name === bannerTitleTokenName && $from.sameParent($to),
    // A title after another part leaves the banner only through the settings.
    Backspace: chainCommands(backToBannerTitle, removeBannerBackward, ({selection}) => {
        const $cursor = get$Cursor(selection);
        return $cursor?.parent.type.name === bannerTitleTokenName && $cursor.parentOffset === 0;
    }),
    Delete: forwardToBannerContent,
    Tab: focusToolbar(false),
    'Shift-Tab': focusToolbar(true),
});
