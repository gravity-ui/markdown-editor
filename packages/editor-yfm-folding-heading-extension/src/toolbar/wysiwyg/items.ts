import type {ToolbarDataType} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ToolbarItem, ToolbarItemWysiwyg} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';

import {toggleHeadingFoldingItemView} from '../view/items';

export const toggleHeadingFoldingItemWysiwyg: ToolbarItemWysiwyg = {
    isActive: (editor) => editor.actions.toggleHeadingFolding?.isActive() ?? false,
    isEnable: (editor) => editor.actions.toggleHeadingFolding?.isEnable() ?? false,
    exec: (editor) => editor.actions.toggleHeadingFolding.run(),
    condition: 'enabled',
};

export const toolbarFoldingHeadingItem: Omit<
    ToolbarItem<typeof ToolbarDataType.SingleButton>,
    'markup'
> = {
    view: toggleHeadingFoldingItemView,
    wysiwyg: toggleHeadingFoldingItemWysiwyg,
};
