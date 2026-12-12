import type {ToolbarDataType} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ToolbarItem} from '@gravity-ui/markdown-editor/markup/toolbars';
import type {ToolbarItemMarkup} from '@gravity-ui/markdown-editor/toolbars';

import {insertYfmHtmlBlock} from '../../markup/commands/insertYfmHtmlBlock';
import {yfmHtmlBlockItemView} from '../view/items';

export const yfmHtmlBlockItemMarkup: ToolbarItemMarkup = {
    exec: (e) => insertYfmHtmlBlock(e.cm),
    isActive: () => false,
    isEnable: () => true,
};

export const toolbarYfmHtmlBlockItem: Omit<
    ToolbarItem<typeof ToolbarDataType.SingleButton>,
    'wysiwyg'
> = {
    view: yfmHtmlBlockItemView,
    markup: yfmHtmlBlockItemMarkup,
};
