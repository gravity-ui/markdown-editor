import type {ToolbarDataType} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ToolbarItem} from '@gravity-ui/markdown-editor/toolbars';

import {yfmHtmlBlockItemMarkup} from './markup/items';
import {yfmHtmlBlockItemView} from './view/items';
import {yfmHtmlBlockItemWysiwyg} from './wysiwyg/items';

export const toolbarYfmHtmlBlockItem: ToolbarItem<typeof ToolbarDataType.SingleButton> = {
    view: yfmHtmlBlockItemView,
    wysiwyg: yfmHtmlBlockItemWysiwyg,
    markup: yfmHtmlBlockItemMarkup,
};
