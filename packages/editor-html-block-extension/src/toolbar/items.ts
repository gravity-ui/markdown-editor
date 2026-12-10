import type {ToolbarDataType, ToolbarItem} from '@gravity-ui/markdown-editor';

import {toolbarYfmHtmlBlockItem as markupItem} from './markup/items';
import {toolbarYfmHtmlBlockItem as wysiwygItem} from './wysiwyg/items';

export const toolbarYfmHtmlBlockItem: ToolbarItem<ToolbarDataType.SingleButton> = {
    ...wysiwygItem,
    ...markupItem,
};
