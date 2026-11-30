import {
    type MToolbarSingleItemData,
    ToolbarDataType,
} from '@gravity-ui/markdown-editor/_/bundle/toolbar/types.js';
import {GPTIcon} from '@gravity-ui/markdown-editor/_/icons/index.js';

import {gptHotKeys} from '../../constants';
import {i18n} from '../../i18n/extension/index';
import {showMarkupGpt} from '../../markup/commands/gpt';

export const mGptToolbarItem: MToolbarSingleItemData = {
    id: 'gpt',
    type: ToolbarDataType.SingleButton,
    hotkey: gptHotKeys.openGptKeyTooltip,
    title: () => `${i18n('help-with-text')}`,
    icon: {data: GPTIcon},
    exec: (e) => showMarkupGpt(e.cm),
    isActive: () => false,
    isEnable: () => true,
};
