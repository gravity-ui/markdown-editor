import type {ToolbarItemMarkup} from '@gravity-ui/markdown-editor/toolbars';

import {showMarkupGpt} from '../../markup/commands/gpt';

export const gptItemMarkup: ToolbarItemMarkup = {
    exec: (e) => showMarkupGpt(e.cm),
    isActive: () => false,
    isEnable: () => true,
};
