import {directiveParser, registerInlineDirective} from '@diplodoc/directive';
import type {PluginSimple} from 'markdown-it';
import type Core from 'markdown-it/lib/parser_core';
import type Token from 'markdown-it/lib/token';

import {bannerTokenName} from '../banner/const';
import {normalizeLinkUrl} from '../url';

import {buttonAttrs} from './attrs';
import {buttonTokenName} from './const';

const isButtonRow = (parents: readonly Token[]) =>
    parents.at(-1)?.type === 'paragraph_open' && parents.at(-2)?.type === `${bannerTokenName}_open`;

const buttonsOutsideRowToText: Core.RuleCore = (state) => {
    const parents: Token[] = [];
    for (const token of state.tokens) {
        if (token.nesting < 0) parents.pop();
        if (token.children && !isButtonRow(parents)) {
            token.children = token.children.map((child) => {
                if (child.type !== buttonTokenName) return child;
                const text = new state.Token('text', '', 0);
                text.content = child.markup;
                return text;
            });
        }
        if (token.nesting > 0) parents.push(token);
    }
};

export const buttonPlugin: PluginSimple = (md) => {
    md.use(directiveParser());
    // TODO: markdown-it-directive 2.0.6 reads the label of `:button` without `[` up to a later `]`
    // and breaks `[Press the :button now](/help)`. Waiting for the package update:
    // https://github.com/hilookas/markdown-it-directive/issues/16
    registerInlineDirective(md, 'button', (state, {content, dests, attrs, startPos, endPos}) => {
        const token = state.push(buttonTokenName, 'a', 0);
        token.content = md.utils.unescapeMd(content?.raw ?? '').trim();
        token.markup = state.src.slice(startPos, endPos);
        token.attrs = Object.entries(
            buttonAttrs({...attrs, href: normalizeLinkUrl(md, dests?.link), title: dests?.string}),
        );
        return true;
    });
    md.core.ruler.before('text_join', `${buttonTokenName}_outside_row`, buttonsOutsideRowToText);
    const {rules} = md.renderer;
    rules[buttonTokenName] = (tokens, idx, _options, _env, self) => {
        const token = tokens[idx];
        return `<a${self.renderAttrs(token)}>${md.utils.escapeHtml(token.content)}</a>`;
    };
};
