import type {ToolbarDataType} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ToolbarItemWysiwyg} from '@gravity-ui/markdown-editor/toolbars';
import type {ToolbarItem} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';

import {yfmHtmlBlockItemView} from '../view/items';

export const yfmHtmlBlockItemWysiwyg: ToolbarItemWysiwyg = {
    exec: (e) => e.actions.createYfmHtmlBlock.run(),
    isActive: (e) => e.actions.createYfmHtmlBlock.isActive(),
    isEnable: (e) => e.actions.createYfmHtmlBlock.isEnable(),
};

export const toolbarYfmHtmlBlockItem: Omit<
    ToolbarItem<typeof ToolbarDataType.SingleButton>,
    'markup'
> = {
    view: yfmHtmlBlockItemView,
    wysiwyg: yfmHtmlBlockItemWysiwyg,
};
