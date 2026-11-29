import type {ContainerDirectiveParams} from '@diplodoc/directive';

import {includes, nonEmptyString, valuesOtherThan} from '../utils';

import {
    type BannerBackground,
    type BannerContent,
    type BannerDimensions,
    type BannerHeight,
    type BannerImage,
    type BannerLayout,
    type BannerTitle,
    type BannerWidth,
    bannerAligns,
    bannerBackgroundDefaults,
    bannerBgColors,
    bannerBgThemes,
    bannerContentDefaults,
    bannerDefaults,
    bannerHeights,
    bannerImageDefaults,
    bannerLayoutDefaults,
    bannerTitleColors,
    bannerTitleDefaults,
    bannerTitleSizes,
    bannerVerticals,
    bannerWidths,
} from './const';

export const isBareContainer = ({inlineContent, dests, contentTitle}: ContainerDirectiveParams) =>
    !inlineContent && !dests && !contentTitle;

export function isBannerHeight(value: unknown): value is BannerHeight {
    return includes(bannerHeights, value);
}

export function isBannerWidth(value: unknown): value is BannerWidth {
    return includes(bannerWidths, value);
}

export function bannerDimensions(attrs: {height?: unknown; width?: unknown}): BannerDimensions {
    return {
        height: isBannerHeight(attrs.height) ? attrs.height : bannerDefaults.height,
        width: isBannerWidth(attrs.width) ? attrs.width : bannerDefaults.width,
    };
}

export function bannerLayout(attrs: {align?: unknown; vertical?: unknown}): BannerLayout {
    return {
        align: includes(bannerAligns, attrs.align) ? attrs.align : bannerLayoutDefaults.align,
        vertical: includes(bannerVerticals, attrs.vertical)
            ? attrs.vertical
            : bannerLayoutDefaults.vertical,
    };
}

export function bannerLayoutValues(layout: BannerLayout): Record<string, string> {
    return valuesOtherThan(layout, bannerLayoutDefaults);
}

export function bannerBackground(
    attrs: Partial<Record<keyof BannerBackground, unknown>>,
): BannerBackground {
    const {'bg-color': color, 'bg-image': image, 'bg-theme': theme, 'bg-image-blur': blur} = attrs;
    const address = nonEmptyString(image);
    return {
        'bg-color': includes(bannerBgColors, color) ? color : bannerBackgroundDefaults['bg-color'],
        'bg-image': address,
        'bg-theme':
            address && includes(bannerBgThemes, theme)
                ? theme
                : bannerBackgroundDefaults['bg-theme'],
        'bg-image-blur': Boolean(address) && (blur === true || blur === 'true'),
    };
}

export function bannerBackgroundValues(background: BannerBackground): Record<string, string> {
    return valuesOtherThan(background, bannerBackgroundDefaults);
}

export function bannerTitle(attrs: {size?: unknown; color?: unknown}): BannerTitle {
    return {
        size:
            bannerTitleSizes.find((size) => size === attrs.size || String(size) === attrs.size) ??
            bannerTitleDefaults.size,
        color: includes(bannerTitleColors, attrs.color) ? attrs.color : bannerTitleDefaults.color,
    };
}

export function bannerTitleValues(attrs: {
    size?: unknown;
    color?: unknown;
}): Record<string, string> {
    return valuesOtherThan(bannerTitle(attrs), bannerTitleDefaults);
}

export function bannerContent(attrs: {color?: unknown}): BannerContent {
    return {
        color: includes(bannerTitleColors, attrs.color) ? attrs.color : bannerContentDefaults.color,
    };
}

export function bannerContentValues(attrs: {color?: unknown}): Record<string, string> {
    return valuesOtherThan(bannerContent(attrs), bannerContentDefaults);
}

export function bannerImage(attrs: Partial<Record<keyof BannerImage, unknown>>): BannerImage {
    const {src, alt, title} = attrs;
    return {
        src: nonEmptyString(src),
        alt: typeof alt === 'string' ? alt : bannerImageDefaults.alt,
        title: nonEmptyString(title),
    };
}

export function bannerImageValues(
    attrs: Partial<Record<keyof BannerImage, unknown>>,
): Record<string, string> {
    return valuesOtherThan(bannerImage(attrs), bannerImageDefaults);
}
