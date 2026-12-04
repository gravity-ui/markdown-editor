import type {ToolbarDataType, ToolbarItem} from '@gravity-ui/markdown-editor';

import {insertExample} from '../../markup/commands/insertExample';
import {exampleItemView} from '../view/items';

export const toolbarExampleItem: Omit<ToolbarItem<ToolbarDataType.SingleButton>, 'wysiwyg'> = {
    view: exampleItemView,
    markup: {
        exec: (e) => insertExample(e.cm),
        isActive: () => false,
        isEnable: () => true,
    },
};
