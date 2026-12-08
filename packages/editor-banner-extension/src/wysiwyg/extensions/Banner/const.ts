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
import {
    type BannerContentFormat,
    type ButtonColor,
    type ButtonView,
    bannerContentFormats,
} from '@gravity-ui/markdown-plugin-banner';

export const insertBannerAction = 'insertBanner';

// The editor mark of each description format of the plugin.
const contentFormatMarks: Record<BannerContentFormat, string> = {
    link: linkMarkName,
    strong: boldMarkName,
    em: italicMarkName,
    ins: underlineMarkName,
    s: strikeMarkName,
    code_inline: codeMarkName,
    monospace: monospaceMarkName,
    color: colorMarkName,
};

export const bannerContentMarks = bannerContentFormats.map((format) => contentFormatMarks[format]);

/** The styles of the first, second and third button that the settings add. */
export const bannerButtonStyles: readonly {view: ButtonView; color: ButtonColor}[] = [
    {view: 'action', color: 'blue'},
    {view: 'normal', color: 'gray'},
    {view: 'flat', color: 'standard'},
];
