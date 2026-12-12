import type {ToolbarDataType} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ToolbarItem} from '@gravity-ui/markdown-editor/toolbars';

import {toolbarBannerItem as markupItem} from './markup/items';
import {toolbarBannerItem as wysiwygItem} from './wysiwyg/items';

export const toolbarBannerItem: ToolbarItem<typeof ToolbarDataType.SingleButton> = {
    ...wysiwygItem,
    ...markupItem,
};
