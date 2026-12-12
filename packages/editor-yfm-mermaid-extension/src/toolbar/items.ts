import type {ToolbarItem} from '@gravity-ui/markdown-editor/toolbars';

import {toolbarMermaidItem as markupItem} from './markup/items';
import {toolbarMermaidItem as wysiwygItem} from './wysiwyg/items';

export const toolbarMermaidItem: ToolbarItem = {
    ...wysiwygItem,
    ...markupItem,
};
