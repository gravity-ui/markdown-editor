import type {ButtonModel} from '@gravity-ui/markdown-plugin-banner';

export const insertBannerAction = 'insertBanner';

export const newBannerButton: Pick<ButtonModel, 'view' | 'color'> = {view: 'action', color: 'blue'};
