import {cn} from '@bem-react/classname';
import gptIcon from '@gravity-ui/markdown-editor/_/common/icons/GPT.js';
import {toolbarLabel} from '@gravity-ui/markdown-editor/_/common/toolbar/labels.js';
import {ToolbarDataType} from '@gravity-ui/markdown-editor/_/common/toolbar/types.js';
import type {WToolbarSingleItemData} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';

import {gptHotKeys} from '../../constants';
import {i18n} from '../../i18n/extension/index';

export const cnGptButton = cn('gpt-button');

export const wGptItemData: WToolbarSingleItemData = {
    type: ToolbarDataType.SingleButton,
    id: 'gpt',
    title: toolbarLabel(i18n, 'help-with-text'),
    hotkey: gptHotKeys.openGptKeyTooltip,
    icon: {data: gptIcon},
    hintWhenDisabled: false,
    exec: (actionsStorage) => actionsStorage.actions.addGptWidget.run({}),
    isActive: (actionsStorage) => actionsStorage.actions.addGptWidget.isActive(),
    isEnable: (actionsStorage) => actionsStorage.actions.addGptWidget.isEnable(),
    className: cnGptButton(),
};
