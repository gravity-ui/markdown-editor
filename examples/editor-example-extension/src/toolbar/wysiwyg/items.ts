import type {ToolbarDataType} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ToolbarItem} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';

import {exampleItemView} from '../view/items';

export const toolbarExampleItem: Omit<
    ToolbarItem<typeof ToolbarDataType.SingleButton>,
    'markup'
> = {
    view: exampleItemView,
    wysiwyg: {
        exec: (e) => e.actions.insertExample.run(),
        isActive: (e) => e.actions.insertExample.isActive(),
        isEnable: (e) => e.actions.insertExample.isEnable(),
    },
};
