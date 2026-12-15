import type {ContainerDirectiveParams} from '@diplodoc/directive';
import type StateBlock from 'markdown-it/lib/rules_block/state_block';
import type Token from 'markdown-it/lib/token';

import {includes, nonEmptyString, valuesOtherThan} from '../utils';

import {
    type BannerBackground,
    type BannerDimensions,
    type BannerHeight,
    type BannerImage,
    type BannerLayout,
    type BannerTitle,
    type BannerWidth,
    bannerBackgroundDefaults,
    bannerBgColors,
    bannerBgThemes,
    bannerCloseTokenName,
    bannerDefaults,
    bannerHaligns,
    bannerHeights,
    bannerImageDefaults,
    bannerLayoutDefaults,
    bannerOpenTokenName,
    bannerTitleColors,
    bannerTitleDefaults,
    bannerTitleSizes,
    bannerValigns,
    bannerWidths,
} from './const';

export const isBareContainer = ({inlineContent, dests, contentTitle}: ContainerDirectiveParams) =>
    !inlineContent && !dests && !contentTitle;

export function canAddBannerPart({tokens, level}: StateBlock, uniqueType?: string) {
    if (!level) return false;
    for (let i = tokens.length - 1; i >= 0; i--) {
        const token = tokens[i];
        if (token.level < level && token.nesting === 1) return token.type === bannerOpenTokenName;
        if (token.level === level && token.type === uniqueType) return false;
    }
    return false;
}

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

type BannerLayoutAttrs = {halign?: unknown; valign?: unknown};

export function bannerLayout(attrs: BannerLayoutAttrs): BannerLayout {
    return {
        halign: includes(bannerHaligns, attrs.halign) ? attrs.halign : bannerLayoutDefaults.halign,
        valign: includes(bannerValigns, attrs.valign) ? attrs.valign : bannerLayoutDefaults.valign,
    };
}

export function bannerLayoutValues(attrs: BannerLayoutAttrs): Record<string, string> {
    return valuesOtherThan(bannerLayout(attrs), bannerLayoutDefaults);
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

export const bannerTitleTag = (size: BannerTitle['size']) => (size === 'text' ? 'p' : `h${size}`);

export function bannerTitleValues(attrs: {
    size?: unknown;
    color?: unknown;
}): Record<string, string> {
    return valuesOtherThan(bannerTitle(attrs), bannerTitleDefaults);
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

export function flattenNestedBanners(tokens: Token[], emit: (token: Token) => void) {
    type Banner = {tokens: Token[]; offset: number; parent?: Banner};
    const nested: Token[][] = [];
    let outer: Token | undefined;
    let current: Banner | undefined;
    for (const token of tokens) {
        if (token.type === bannerOpenTokenName && outer) {
            current = {tokens: [], offset: token.level - outer.level, parent: current};
            nested.push(current.tokens);
        }
        if (current) {
            token.level -= current.offset;
            current.tokens.push(token);
            if (token.type === bannerCloseTokenName) current = current.parent;
            continue;
        }

        emit(token);
        if (token.type === bannerOpenTokenName) outer = token;
        if (token.type !== bannerCloseTokenName) continue;
        outer = undefined;
        for (const banner of nested) banner.forEach(emit);
        nested.length = 0;
    }
}
