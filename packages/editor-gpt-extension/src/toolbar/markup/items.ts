import type {ToolbarItemMarkup} from '@gravity-ui/markdown-editor/toolbars';

import {showMarkupGpt} from '../../markup/commands/showMarkupGpt';
import {gptItemView} from '../view/items';

export const gptItemMarkup: ToolbarItemMarkup = {
    exec: (e) => showMarkupGpt(e.cm),
    isActive: () => false,
    isEnable: () => true,
};

export const toolbarGptItem = {view: gptItemView, markup: gptItemMarkup};
