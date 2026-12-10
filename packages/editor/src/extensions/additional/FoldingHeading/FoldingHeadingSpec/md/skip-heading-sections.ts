import {TokenType} from '@diplodoc/folding-headings-extension';
import type {MarkdownIt} from 'markdown-it';

const ignoreTokenTypes: readonly string[] = [
    TokenType.SectionOpen,
    TokenType.SectionClose,
    TokenType.ContentOpen,
    TokenType.ContentClose,
];

/** Filter heading section tokens, which are not needed in prosemirror-document */
export const skipSectionsPlugin = (md: MarkdownIt) => {
    md.core.ruler.push('skip-heading-sections', (state) => {
        state.tokens = state.tokens.filter((token) => !ignoreTokenTypes.includes(token.type));
    });
};
