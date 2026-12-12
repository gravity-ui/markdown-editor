import type {ToolbarDataType} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ToolbarItem} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';

import {mermaidItemView} from '../view/items';

export const toolbarMermaidItem: Omit<
    ToolbarItem<typeof ToolbarDataType.SingleButton>,
    'markup'
> = {
    view: mermaidItemView,
    wysiwyg: {
        exec: (e) => e.actions.createMermaid.run(),
        isActive: (e) => e.actions.createMermaid.isActive(),
        isEnable: (e) => e.actions.createMermaid.isEnable(),
    },
};
