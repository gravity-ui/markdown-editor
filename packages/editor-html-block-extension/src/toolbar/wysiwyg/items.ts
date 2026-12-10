import type {ToolbarDataType, ToolbarItem} from '@gravity-ui/markdown-editor';

import {yfmHtmlBlockItemView} from '../view/items';

export const toolbarYfmHtmlBlockItem: Omit<ToolbarItem<ToolbarDataType.SingleButton>, 'markup'> = {
    view: yfmHtmlBlockItemView,
    wysiwyg: {
        exec: (e) => e.actions.createYfmHtmlBlock.run(),
        isActive: (e) => e.actions.createYfmHtmlBlock.isActive(),
        isEnable: (e) => e.actions.createYfmHtmlBlock.isEnable(),
    },
};
