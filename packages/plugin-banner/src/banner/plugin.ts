import {
    type LeafBlockDirectiveHandler,
    directiveParser,
    registerContainerDirective,
    registerLeafBlockDirective,
} from '@diplodoc/directive';
import type {PluginSimple} from 'markdown-it';
import type Core from 'markdown-it/lib/parser_core';
import type Renderer from 'markdown-it/lib/renderer';
import type StateBlock from 'markdown-it/lib/rules_block/state_block';
import type StateCore from 'markdown-it/lib/rules_core/state_core';
import type Token from 'markdown-it/lib/token';

import {parseButtons} from '../button/plugin';
import {normalizeLinkUrl} from '../url';

import {bannerAttrs, bannerImageAttrs, bannerTitleAttrs} from './attrs';
import {
    bannerActionsClassName,
    bannerActionsTokenName,
    bannerButtonLimit,
    bannerCloseTokenName,
    bannerContentClassName,
    bannerContentTokenName,
    bannerImageFrameClassName,
    bannerImageTokenName,
    bannerOpenTokenName,
    bannerTitleTokenName,
    bannerTokenName,
} from './const';
import {bannerTitle, bannerTitleTag, flattenNestedBanners, isBareContainer} from './utils';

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
const renderBannerImage: Renderer.RenderRule = (tokens, idx, options, _env, self) =>
    `<div class="${bannerImageFrameClassName}">${self.renderToken(tokens, idx, options)}</div>\n`;

// Spaces and line breaks separate the buttons; the rest of the content and extra buttons are dropped.
const tokenizeActions = (state: StateBlock, {raw}: {raw: string}) => {
    state.tokens.push(...parseButtons(state, raw).slice(0, bannerButtonLimit));
};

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
const normalizeBanners: Core.RuleCore = (state) => {
    if (!/:::[ \t]*banner/i.test(state.src)) return;

    const tokens: Token[] = [];
    const blocks: Token[] = [];
    const inline: Token[] = [];
    const images: Token[] = [];
    let banner: Token | undefined;
    const append = (token: Token) => {
        if (token.type === bannerOpenTokenName) {
            banner = token;
        } else if (token.type === bannerCloseTokenName) {
            tokens.push(token);
            for (let i = 1; i < images.length; i++) tokens.push(images[i]);
            images.length = 0;
            banner = undefined;
            return;
        } else if (token.type === bannerImageTokenName && banner) {
            if (banner.attrGet('data-halign') === 'center') return;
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
    flattenNestedBanners(state.tokens, (token) => {
        if (content && (depth || !contentBlockTokens.includes(token.type))) {
            depth += token.nesting;
            if (!token.type.startsWith(bannerContentTokenName)) blocks.push(token);
            return;
        }
        const {children} = token;
        if (content && children) {
            let kept = 0;
            for (const child of children) {
                if (contentInlineTokens.includes(child.type.replace(/_(open|close)$/, ''))) {
                    children[kept++] = child;
                } else if (!child.nesting) {
                    inline.push(child);
                }
            }
            children.length = kept;
        }
        append(token);
        if (token.type === contentOpenTokenName) content = Boolean(banner);
        if (token.type === contentCloseTokenName) content = false;
        if (token.type !== bannerCloseTokenName) return;
        if (blocks.length) blocks.splice(0).forEach(append);
        if (inline.length) tokens.push(...paragraph(state, inline.splice(0)));
    });
    state.tokens = tokens;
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
