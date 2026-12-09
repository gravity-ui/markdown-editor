import type {ButtonColor, ButtonView} from '@gravity-ui/markdown-plugin-banner';

export const insertBannerAction = 'insertBanner';

/** The styles of the first, second and third button that the settings add. */
export const bannerButtonStyles: readonly {view: ButtonView; color: ButtonColor}[] = [
    {view: 'action', color: 'blue'},
    {view: 'normal', color: 'gray'},
    {view: 'flat', color: 'standard'},
];
