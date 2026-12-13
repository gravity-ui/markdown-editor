import GPTIcon from '@gravity-ui/markdown-editor/_/common/icons/GPT.js';
import {toolbarLabel} from '@gravity-ui/markdown-editor/_/common/toolbar/labels.js';
import {ToolbarDataType} from '@gravity-ui/markdown-editor/_/common/toolbar/types.js';
import type {MToolbarSingleItemData} from '@gravity-ui/markdown-editor/markup/toolbars';

import {gptHotKeys} from '../../constants';
import {i18n} from '../../i18n/extension';
import {showMarkupGpt} from '../../markup/commands/showMarkupGpt';

export const mGptToolbarItem: MToolbarSingleItemData = {
    id: 'gpt',
    type: ToolbarDataType.SingleButton,
    hotkey: gptHotKeys.openGptKeyTooltip,
    title: toolbarLabel(i18n, 'help-with-text'),
    icon: {data: GPTIcon},
    exec: (e) => showMarkupGpt(e.cm),
    isActive: () => false,
    isEnable: () => true,
};
