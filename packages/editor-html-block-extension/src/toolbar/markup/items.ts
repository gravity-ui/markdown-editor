import type {ToolbarDataType, ToolbarItem} from '@gravity-ui/markdown-editor';

import {insertYfmHtmlBlock} from '../../markup/commands/insertYfmHtmlBlock';
import {yfmHtmlBlockItemView} from '../view/items';

export const toolbarYfmHtmlBlockItem: Omit<ToolbarItem<ToolbarDataType.SingleButton>, 'wysiwyg'> = {
    view: yfmHtmlBlockItemView,
    markup: {
        exec: (e) => insertYfmHtmlBlock(e.cm),
        isActive: () => false,
        isEnable: () => true,
    },
};
