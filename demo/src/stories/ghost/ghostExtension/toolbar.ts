import {Ghost} from '@gravity-ui/icons';
import {ToolbarDataType} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ToolbarItemMarkup} from '@gravity-ui/markdown-editor/markup/toolbars';
import type {ToolbarItemView} from '@gravity-ui/markdown-editor/toolbars';

import {showGhostPopup} from './commands';

export const ghostPopupItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: 'Show ghost',
    icon: {data: Ghost},
};

export const ghostPopupItemMarkup: ToolbarItemMarkup = {
    exec: (e) => showGhostPopup(e.cm),
    isActive: () => false,
    isEnable: () => true,
};
