import {
    type LeafBlockDirectiveHandler,
    directiveParser,
    registerContainerDirective,
    registerLeafBlockDirective,
} from '@diplodoc/directive';
import type {MarkdownIt, RendererRule, StateBlock, StateCore, Token} from 'markdown-it';

import {parseButtons} from '../button/plugin';
import {normalizeLinkUrl} from '../url';

import {bannerAttrs, bannerImageAttrs, bannerTitleAttrs} from './attrs';
import {
    bannerActionsClassName,
    bannerActionsTokenName,
    bannerButtonLimit,
    bannerContentClassName,
    bannerContentTokenName,
    bannerImageFrameClassName,
    bannerImageTokenName,
    bannerTitleTokenName,
    bannerTokenName,
} from './const';
import {bannerTitle, bannerTitleTag, isBareContainer} from './utils';

const bannerTitleHandler: LeafBlockDirectiveHandler = (state, params) => {
    if (!params.inlineContent || params.dests) return false;
    const text = state.md.utils.unescapeMd(params.inlineContent.raw).trim();
    const tag = bannerTitleTag(bannerTitle(params.attrs ?? {}).size);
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
const renderBannerImage: RendererRule = (tokens, idx, options, _env, self) =>
    `<div class="${bannerImageFrameClassName}">${self.renderToken(tokens, idx, options)}</div>\n`;

// Spaces and line breaks separate the buttons; the rest of the content and extra buttons are dropped.
const tokenizeActions = (state: StateBlock, {raw}: {raw: string}) => {
    state.tokens.push(...parseButtons(state, raw).slice(0, bannerButtonLimit));
};

const bannerOpenTokenName = `${bannerTokenName}_open`;
const bannerCloseTokenName = `${bannerTokenName}_close`;
const contentOpenTokenName = `${bannerContentTokenName}_open`;
const contentCloseTokenName = `${bannerContentTokenName}_close`;

const emptyParts = [contentOpenTokenName, `${bannerActionsTokenName}_open`];

const contentBlockTokens = [
    'paragraph_open',
    'paragraph_close',
    'heading_open',
    'heading_close',
    'inline',
    contentCloseTokenName,
];
const contentInlineTokens = [
    'text',
    'softbreak',
    'hardbreak',
    'strong',
    'em',
    'ins',
    's',
    'code_inline',
    'link',
    'mark',
    'monospace',
    'color',
];

const paragraph = ({Token}: StateCore, children: Token[]) => {
    const open = new Token('paragraph_open', 'p', 1);
    const inline = new Token('inline', '', 0);
    inline.children = children;
    const close = new Token('paragraph_close', 'p', -1);
    open.block = close.block = true;
    return [open, inline, close];
};

// The description keeps paragraphs and headings. Other blocks move after the banner, other inline
// content moves to a paragraph after them, other formats leave their text.
const normalizeBanners = (state: StateCore) => {
    if (!/:::[ \t]*banner/i.test(state.src)) return;

    const tokens: Token[] = [];
    const blocks: Token[] = [];
    const inline: Token[] = [];
    let images: Token[] | null | undefined;
    const append = (token: Token) => {
        if (token.type === bannerOpenTokenName) {
            images = token.attrGet('data-halign') === 'center' ? null : [];
        } else if (token.type === bannerCloseTokenName) {
            tokens.push(token, ...(images?.slice(1) ?? []));
            images = undefined;
            return;
        } else if (token.type === bannerImageTokenName && images !== undefined) {
            if (!images) return;
            images.push(token);
            if (images.length > 1) return;
        }
        const previous = tokens[tokens.length - 1];
        if (token.nesting === -1 && emptyParts.includes(previous?.type)) {
            for (const part of [previous, token]) part.hidden = true;
        }
        tokens.push(token);
    };

    let content = false;
    let depth = 0;
    separateBanners(state.tokens, (token) => {
        if (content && (depth || !contentBlockTokens.includes(token.type))) {
            depth += token.nesting;
            if (!token.type.startsWith(bannerContentTokenName)) blocks.push(token);
            return;
        }
        if (content && token.children) {
            const children = token.children.filter((child) => {
                if (contentInlineTokens.includes(child.type.replace(/_(open|close)$/, ''))) {
                    return true;
                }
                if (!child.nesting) inline.push(child);
                return false;
            });
            Object.assign(token, {children});
        }
        append(token);
        if (token.type === contentOpenTokenName) content = images !== undefined;
        if (token.type === contentCloseTokenName) content = false;
        if (token.type !== bannerCloseTokenName) return;
        if (blocks.length) blocks.splice(0).forEach(append);
        if (inline.length) tokens.push(...paragraph(state, inline.splice(0)));
    });
    state.tokens = tokens;
};

// Keep existing nested markup readable: emit each banner at the outer level, in opening order.
function separateBanners(tokens: Token[], emit: (token: Token) => void) {
    const banners: Token[][] = [];
    const stack: Token[][] = [];
    for (const token of tokens) {
        if (token.type === bannerOpenTokenName) {
            const banner: Token[] = [];
            banners.push(banner);
            stack.push(banner);
        }
        const current = stack[stack.length - 1];
        if (!current) {
            emit(token);
            continue;
        }
        current.push(token);
        if (token.type !== bannerCloseTokenName) continue;
        stack.pop();
        if (stack.length) continue;

        const level = banners[0][0].level;
        for (const banner of banners) {
            const offset = banner[0].level - level;
            for (const part of banner) {
                part.level -= offset;
                emit(part);
            }
        }
        banners.length = 0;
    }
}

export const bannerPlugin = (md: MarkdownIt) => {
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
    registerContainerDirective(md, {
        name: 'banner-actions',
        match: isBareContainer,
        container: {
            tag: 'div',
            token: bannerActionsTokenName,
            attrs: {class: bannerActionsClassName},
        },
        contentTokenizer: tokenizeActions,
    });
    registerLeafBlockDirective(md, 'banner-image', bannerImageHandler);
    md.core.ruler.push(`${bannerContentTokenName}_keep_text`, normalizeBanners);
    const {rules} = md.renderer;
    rules[bannerImageTokenName] = renderBannerImage;
};
