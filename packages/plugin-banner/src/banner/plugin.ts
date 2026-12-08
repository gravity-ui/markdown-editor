import {
    type LeafBlockDirectiveHandler,
    directiveParser,
    registerContainerDirective,
    registerLeafBlockDirective,
} from '@diplodoc/directive';
import type MarkdownIt from 'markdown-it';
import type {PluginSimple} from 'markdown-it';
import type Core from 'markdown-it/lib/parser_core';
import type Renderer from 'markdown-it/lib/renderer';
import type StateCore from 'markdown-it/lib/rules_core/state_core';
import type Token from 'markdown-it/lib/token';

import {type SlotMatch, type Unwrap, outsideRule, slotsRule} from '../slots';
import {normalizeLinkUrl} from '../url';

import {bannerAttrs, bannerImageAttrs, bannerTitleAttrs} from './attrs';
import {
    bannerContentClassName,
    bannerContentFormats,
    bannerContentTokenName,
    bannerImageFrameClassName,
    bannerImageTokenName,
    bannerParts,
    bannerTitleTokenName,
    bannerTokenName,
} from './const';
import {bannerTitle, isBareContainer} from './utils';

const bannerTitleHandler: LeafBlockDirectiveHandler = (state, params) => {
    if (!params.inlineContent || params.dests) return false;
    const text = state.md.utils.unescapeMd(params.inlineContent.raw).trim();
    const tag = `h${bannerTitle(params.attrs ?? {}).size}`;
    const open = state.push(`${bannerTitleTokenName}_open`, tag, 1);
    open.map = [params.startLine, params.endLine];
    open.markup = '::banner-title';
    open.attrs = Object.entries(bannerTitleAttrs(params.attrs ?? {}));
    open.hidden = !text;
    if (text) state.push('text', '', 0).content = text;
    state.push(`${bannerTitleTokenName}_close`, tag, -1).hidden = open.hidden;
    return true;
};

const bannerImageHandler: LeafBlockDirectiveHandler = (state, params) => {
    const {inlineContent, dests, contentTitle} = params;
    if (contentTitle) return false;
    let attrs = params.attrs ?? {};
    if (inlineContent || dests) {
        if (!inlineContent || !dests || params.attrs) return false;
        attrs = {
            src: dests.link ?? '',
            alt: state.md.utils.unescapeAll(inlineContent.raw),
            title: dests.string ?? '',
        };
    }
    const src = normalizeLinkUrl(state.md, attrs.src);
    const token = state.push(bannerImageTokenName, 'img', 0);
    token.map = [params.startLine, params.endLine];
    token.markup = '::banner-image';
    token.attrs = Object.entries(bannerImageAttrs({...attrs, src}));
    token.hidden = !src;
    return true;
};

// A part without an image keeps its empty frame, as in the editor.
const renderBannerImage: Renderer.RenderRule = (tokens, idx, options, _env, self) =>
    `<div class="${bannerImageFrameClassName}">${self.renderToken(tokens, idx, options)}</div>\n`;

const contentOpenTokenName = `${bannerContentTokenName}_open`;
const contentCloseTokenName = `${bannerContentTokenName}_close`;

const hideEmptyContent: Core.RuleCore = ({tokens}) => {
    tokens.forEach((token, idx) => {
        const close = tokens[idx + 1];
        if (token.type === contentOpenTokenName && close?.type === contentCloseTokenName) {
            token.hidden = true;
            close.hidden = true;
        }
    });
};

const paragraph = ({Token}: StateCore, children: Token[], map: Token['map']) => {
    const open = new Token('paragraph_open', 'p', 1);
    open.map = map;
    const inline = new Token('inline', '', 0);
    inline.children = children;
    inline.content = children.map(({content}) => content).join('');
    const close = new Token('paragraph_close', 'p', -1);
    for (const token of [open, inline, close]) token.block = true;
    return [open, inline, close];
};

const bannerOpenTokenName = `${bannerTokenName}_open`;
const bannerCloseTokenName = `${bannerTokenName}_close`;

const contentInlineTypes: readonly string[] = [
    'text',
    'softbreak',
    'hardbreak',
    ...bannerContentFormats,
];

const isContentInline = ({type}: Token) =>
    contentInlineTypes.includes(type.replace(/_(open|close)$/, ''));

const withLink = ({Token}: StateCore, token: Token, link?: Token) =>
    link ? [link, token, new Token('link_close', 'a', -1)] : [token];

// Text loses the formats that the description does not list; other inline content, such as an
// image, moves with its link to a paragraph after the banner.
const keepContentFormats: Core.RuleCore = (state) => {
    const kept: Token[] = [];
    const moved: Token[][] = [];
    let depth = 0;
    for (const token of state.tokens) {
        if (token.type === bannerOpenTokenName) moved.push([]);
        if (token.type === contentOpenTokenName) depth++;
        if (token.type === contentCloseTokenName) depth--;
        if (depth && token.children) {
            let link: Token | undefined;
            token.children = token.children.filter((child) => {
                if (child.type === 'link_open') link = child;
                if (child.type === 'link_close') link = undefined;
                if (isContentInline(child)) return true;
                if (!child.nesting) moved[moved.length - 1]?.push(...withLink(state, child, link));
                return false;
            });
        }
        kept.push(token);
        const inline = token.type === bannerCloseTokenName && moved.pop();
        if (inline && inline.length) kept.push(...paragraph(state, inline, null));
    }
    state.tokens = kept;
};

const isContentBlock: SlotMatch = ([open]) =>
    open.type === 'paragraph_open' || (open.type === 'heading_open' && !open.meta?.folding);

const keepContentBlocks = slotsRule(bannerContentTokenName, [{match: isContentBlock}]);

const isPart =
    (...parts: readonly string[]): SlotMatch =>
    ([open]) =>
        parts.includes(open.type.replace(/_open$/, ''));

const keepBannerParts = slotsRule(
    bannerTokenName,
    bannerParts.map((part) => ({match: isPart(part), limit: part === 'paragraph' ? Infinity : 1})),
);

const titleToParagraph: Unwrap = ([open, text], state) =>
    open.hidden ? [] : paragraph(state, [text], open.map);

const imageToParagraph: Unwrap = ([part], state) => {
    const src = part.attrGet('src');
    if (!src) return [];
    const alt = part.attrGet('alt') ?? '';
    const image = new state.Token('image', 'img', 0);
    image.attrs = [
        ['src', src],
        ['alt', ''],
    ];
    const title = part.attrGet('title');
    if (title) image.attrs.push(['title', title]);
    const text = new state.Token('text', '', 0);
    text.content = alt;
    image.children = [text];
    image.content = alt;
    return paragraph(state, [image], part.map);
};

const unwrapPartsOutsideBanner = outsideRule(bannerTokenName, {
    [`${bannerTitleTokenName}_open`]: titleToParagraph,
    [`${bannerContentTokenName}_open`]: (group) => group.slice(1, -1),
    [bannerImageTokenName]: imageToParagraph,
});

// Runs after the core rules of every plugin, so the filters also see the blocks they add.
const processAfterCoreRules = (md: MarkdownIt, rules: Core.RuleCore[]) => {
    const process = md.core.process.bind(md.core);
    md.core.process = (state) => {
        process(state);
        for (const rule of rules) rule(state);
    };
};

// The horizontal alignment puts the text and the image side by side; a centered text leaves
// no side for the image.
const dropCenteredImage: Core.RuleCore = (state) => {
    const centered: boolean[] = [];
    state.tokens = state.tokens.filter((token) => {
        if (token.type === bannerOpenTokenName) {
            centered.push(token.attrGet('data-halign') === 'center');
        } else if (token.type === bannerCloseTokenName) {
            centered.pop();
        }
        return token.type !== bannerImageTokenName || !centered[centered.length - 1];
    });
};

export const bannerPlugin: PluginSimple = (md) => {
    md.use(directiveParser());
    registerContainerDirective(md, {
        name: 'banner',
        match: isBareContainer,
        container: {
            tag: 'div',
            token: bannerTokenName,
            attrs: ({attrs = {}}) =>
                bannerAttrs({...attrs, 'bg-image': normalizeLinkUrl(md, attrs['bg-image'])}),
        },
    });
    registerLeafBlockDirective(md, 'banner-title', bannerTitleHandler);
    registerContainerDirective(md, {
        name: 'banner-content',
        match: isBareContainer,
        container: {
            tag: 'div',
            token: bannerContentTokenName,
            attrs: {class: bannerContentClassName},
        },
    });
    registerLeafBlockDirective(md, 'banner-image', bannerImageHandler);
    processAfterCoreRules(md, [
        keepBannerParts,
        unwrapPartsOutsideBanner,
        keepContentBlocks,
        keepContentFormats,
        // The blocks that the description moves out leave the banner as well.
        keepBannerParts,
        unwrapPartsOutsideBanner,
        hideEmptyContent,
        dropCenteredImage,
    ]);
    const {rules} = md.renderer;
    rules[bannerImageTokenName] = renderBannerImage;
};
