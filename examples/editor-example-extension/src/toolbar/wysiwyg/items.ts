import type {ToolbarDataType, ToolbarItem} from '@gravity-ui/markdown-editor';

import {exampleItemView} from '../view/items';

export const toolbarExampleItem: Omit<ToolbarItem<ToolbarDataType.SingleButton>, 'markup'> = {
    view: exampleItemView,
    wysiwyg: {
        exec: (e) => e.actions.insertExample.run(),
        isActive: (e) => e.actions.insertExample.isActive(),
        isEnable: (e) => e.actions.insertExample.isEnable(),
    },
};
