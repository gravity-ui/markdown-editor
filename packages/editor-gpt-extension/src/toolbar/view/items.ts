import gptIcon from '@gravity-ui/markdown-editor/_/common/icons/GPT.js';
import {toolbarLabel} from '@gravity-ui/markdown-editor/_/common/toolbar/labels.js';
import {ToolbarDataType} from '@gravity-ui/markdown-editor/_/common/toolbar/types.js';
import type {ToolbarItemView} from '@gravity-ui/markdown-editor/toolbars';

import {gptHotKeys} from '../../constants';
import {i18n as i18nGpt} from '../../i18n/extension';

export const gptItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18nGpt, 'help-with-text'),
    hotkey: gptHotKeys.openGptKeyTooltip,
    icon: {data: gptIcon},
};
