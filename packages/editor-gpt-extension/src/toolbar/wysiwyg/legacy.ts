import {cn} from '@bem-react/classname';
import type {WToolbarSingleItemData} from '@gravity-ui/markdown-editor/_/bundle/toolbar/types.js';
import gptIcon from '@gravity-ui/markdown-editor/_/icons/GPT.js';
import {ToolbarDataType} from '@gravity-ui/markdown-editor/_/toolbar/types.js';

import {gptHotKeys} from '../../constants';
import {i18n} from '../../i18n/extension/index';

export const cnGptButton = cn('gpt-button');

export const wGptItemData: WToolbarSingleItemData = {
    type: ToolbarDataType.SingleButton,
    id: 'gpt',
    title: () => `${i18n('help-with-text')}`,
    hotkey: gptHotKeys.openGptKeyTooltip,
    icon: {data: gptIcon},
    hintWhenDisabled: false,
    exec: (actionsStorage) => actionsStorage.actions.addGptWidget.run({}),
    isActive: (actionsStorage) => actionsStorage.actions.addGptWidget.isActive(),
    isEnable: (actionsStorage) => actionsStorage.actions.addGptWidget.isEnable(),
    className: cnGptButton(),
};
