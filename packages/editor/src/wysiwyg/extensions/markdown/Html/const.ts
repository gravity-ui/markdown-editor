import type {ValueOf} from 'src/common/utils/helpers';

export const HtmlNode = {
    Block: 'html_block',
    Inline: 'html_inline',
} as const;

export type HtmlNode = ValueOf<typeof HtmlNode>;

export const HtmlAttr = {
    Content: 'html-content',
} as const;

export type HtmlAttr = ValueOf<typeof HtmlAttr>;
