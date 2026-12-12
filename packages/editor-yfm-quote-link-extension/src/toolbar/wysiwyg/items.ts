import type {ToolbarDataType} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ToolbarItem, ToolbarItemWysiwyg} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';

import {quoteLinkItemView} from '../view/items';

export const quoteLinkItemWysiwyg: ToolbarItemWysiwyg = {
    exec: (e) => {
        e.actions.quoteLink.run();
        e.actions.addLinkToQuoteLink.run();
    },
    isActive: (e) => e.actions.quoteLink.isActive(),
    isEnable: (e) => e.actions.quoteLink.isEnable(),
};

export const toolbarQuoteLinkItem: Omit<
    ToolbarItem<typeof ToolbarDataType.SingleButton>,
    'markup'
> = {
    view: quoteLinkItemView,
    wysiwyg: quoteLinkItemWysiwyg,
};
