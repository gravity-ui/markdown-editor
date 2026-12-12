import type {ToolbarDataType} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ToolbarItem} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';

import {bannerItemView} from '../view/items';

export const toolbarBannerItem: Omit<ToolbarItem<typeof ToolbarDataType.SingleButton>, 'markup'> = {
    view: bannerItemView,
    wysiwyg: {
        exec: (e) => e.actions.insertBanner.run(),
        isActive: (e) => e.actions.insertBanner.isActive(),
        isEnable: (e) => e.actions.insertBanner.isEnable(),
    },
};
