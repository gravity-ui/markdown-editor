import type {ToolbarDataType} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ToolbarItem} from '@gravity-ui/markdown-editor/markup/toolbars';

import {insertMermaidDiagram} from '../../markup/commands/insertMermaidDiagram';
import {mermaidItemView} from '../view/items';

export const toolbarMermaidItem: Omit<
    ToolbarItem<typeof ToolbarDataType.SingleButton>,
    'wysiwyg'
> = {
    view: mermaidItemView,
    markup: {
        exec: (e) => insertMermaidDiagram(e.cm),
        isActive: () => false,
        isEnable: () => true,
    },
};
