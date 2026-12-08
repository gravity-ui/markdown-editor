import {
    boldMarkName,
    codeMarkName,
    colorMarkName,
    italicMarkName,
    linkMarkName,
    monospaceMarkName,
    strikeMarkName,
    underlineMarkName,
} from '@gravity-ui/markdown-editor/specs';
import type {ButtonColor, ButtonView} from '@gravity-ui/markdown-plugin-banner';

export const insertBannerAction = 'insertBanner';

export const bannerContentMarks = [
    boldMarkName,
    italicMarkName,
    underlineMarkName,
    strikeMarkName,
    codeMarkName,
    monospaceMarkName,
    colorMarkName,
    linkMarkName,
];

/** The styles of the first, second and third button that the settings add. */
export const bannerButtonStyles: readonly {view: ButtonView; color: ButtonColor}[] = [
    {view: 'action', color: 'blue'},
    {view: 'normal', color: 'gray'},
    {view: 'flat', color: 'standard'},
];
