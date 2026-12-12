import type {ToolbarDataType} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ToolbarItem} from '@gravity-ui/markdown-editor/markup/toolbars';

import {insertExample} from '../../markup/commands/insertExample';
import {exampleItemView} from '../view/items';

export const toolbarExampleItem: Omit<
    ToolbarItem<typeof ToolbarDataType.SingleButton>,
    'wysiwyg'
> = {
    view: exampleItemView,
    markup: {
        exec: (e) => insertExample(e.cm),
        isActive: () => false,
        isEnable: () => true,
    },
};
