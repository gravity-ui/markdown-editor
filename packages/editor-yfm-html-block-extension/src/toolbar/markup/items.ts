import type {ToolbarDataType, ToolbarItem} from '@gravity-ui/markdown-editor';
import type {ToolbarItemMarkup} from '@gravity-ui/markdown-editor/toolbars';

import {insertYfmHtmlBlock} from '../../markup/commands/insertYfmHtmlBlock';
import {yfmHtmlBlockItemView} from '../view/items';

export const yfmHtmlBlockItemMarkup: ToolbarItemMarkup = {
    exec: (e) => insertYfmHtmlBlock(e.cm),
    isActive: () => false,
    isEnable: () => true,
};

export const toolbarYfmHtmlBlockItem: Omit<ToolbarItem<ToolbarDataType.SingleButton>, 'wysiwyg'> = {
    view: yfmHtmlBlockItemView,
    markup: yfmHtmlBlockItemMarkup,
};
