import type {ToolbarDataType, ToolbarItem} from '@gravity-ui/markdown-editor';

import {yfmHtmlBlockItemMarkup} from './markup/items';
import {yfmHtmlBlockItemView} from './view/items';
import {yfmHtmlBlockItemWysiwyg} from './wysiwyg/items';

export const toolbarYfmHtmlBlockItem: ToolbarItem<ToolbarDataType.SingleButton> = {
    view: yfmHtmlBlockItemView,
    wysiwyg: yfmHtmlBlockItemWysiwyg,
    markup: yfmHtmlBlockItemMarkup,
};
