import {ToolbarDataType} from '@gravity-ui/markdown-editor/_/toolbar/types.js';
import gptIcon from '@gravity-ui/markdown-editor/_/icons/GPT.js';
import type {ToolbarItemView} from '@gravity-ui/markdown-editor/toolbars';

import {gptHotKeys} from '../../constants';
import {i18n as i18nGpt} from '../../i18n/extension';

export const gptItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: i18nGpt.bind(null, 'help-with-text'),
    hotkey: gptHotKeys.openGptKeyTooltip,
    icon: {data: gptIcon},
};
