import type {ToolbarDataType} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ToolbarItem} from '@gravity-ui/markdown-editor/toolbars';

import {toolbarQuoteLinkItem as markupItem} from './markup/items';
import {toolbarQuoteLinkItem as wysiwygItem} from './wysiwyg/items';

export const toolbarQuoteLinkItem: ToolbarItem<typeof ToolbarDataType.SingleButton> = {
    ...wysiwygItem,
    ...markupItem,
};
