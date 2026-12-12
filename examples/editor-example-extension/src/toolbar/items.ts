import type {ToolbarDataType} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ToolbarItem} from '@gravity-ui/markdown-editor/toolbars';

import {toolbarExampleItem as markupItem} from './markup/items';
import {toolbarExampleItem as wysiwygItem} from './wysiwyg/items';

export const toolbarExampleItem: ToolbarItem<typeof ToolbarDataType.SingleButton> = {
    ...wysiwygItem,
    ...markupItem,
};
