import type {ToolbarItem, ToolbarItemMarkup} from '@gravity-ui/markdown-editor/markup/toolbars';

import {insertBlockquoteLink} from '../../markup/commands/insertBlockquoteLink';
import {quoteLinkItemView} from '../view/items';

export const quoteLinkItemMarkup: ToolbarItemMarkup = {
    exec: (e) => insertBlockquoteLink(e.cm),
    isActive: () => false,
    isEnable: () => true,
};

export const toolbarQuoteLinkItem: Omit<ToolbarItem, 'wysiwyg'> = {
    view: quoteLinkItemView,
    markup: quoteLinkItemMarkup,
};
