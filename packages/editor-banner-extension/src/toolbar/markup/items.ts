import type {ToolbarItem} from '@gravity-ui/markdown-editor/markup/toolbars';

import {insertBanner} from '../../markup/commands/insertBanner';
import {bannerItemView} from '../view/items';

export const toolbarBannerItem: Omit<ToolbarItem, 'wysiwyg'> = {
    view: bannerItemView,
    markup: {
        exec: (e) => insertBanner(e.cm),
        isActive: () => false,
        isEnable: () => true,
    },
};
