import type {ToolbarDataType, ToolbarItem} from '@gravity-ui/markdown-editor';

import {toolbarColumnsItem as markupItem} from './markup/items';
import {toolbarColumnsItem as wysiwygItem} from './wysiwyg/items';

export const toolbarColumnsItem: ToolbarItem<ToolbarDataType.ButtonPopup> = {
    ...wysiwygItem,
    ...markupItem,
};
