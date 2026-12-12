export const HtmlNode = {
    Block: 'html_block',
    Inline: 'html_inline',
} as const;

export type HtmlNode = (typeof HtmlNode)[keyof typeof HtmlNode];

export const HtmlAttr = {
    Content: 'html-content',
} as const;

export type HtmlAttr = (typeof HtmlAttr)[keyof typeof HtmlAttr];
