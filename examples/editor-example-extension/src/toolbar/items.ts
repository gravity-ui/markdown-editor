import type {ToolbarDataType, ToolbarItem} from '@gravity-ui/markdown-editor';

import {toolbarExampleItem as markupItem} from './markup/items';
import {toolbarExampleItem as wysiwygItem} from './wysiwyg/items';

export const toolbarExampleItem: ToolbarItem<ToolbarDataType.SingleButton> = {
    ...wysiwygItem,
    ...markupItem,
};
