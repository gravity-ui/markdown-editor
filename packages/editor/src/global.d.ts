declare const __VERSION__: string;

declare module 'markdown-it-attrs' {
    import type {MarkdownIt} from 'markdown-it';

    import type {YfmConfigsSpecsOptions} from 'src/extensions/yfm/YfmConfigs/YfmConfigsSpecs';
    type AttrsOptions = NonNullable<YfmConfigsSpecsOptions['attrs']>;
    declare const plugin: (md: MarkdownIt, options?: AttrsOptions) => void;
    export = plugin;
}

declare module 'markdown-it-deflist' {
    import type {MarkdownIt} from 'markdown-it';
    declare const plugin: (md: MarkdownIt) => void;
    export = plugin;
}

declare module 'markdown-it-mark' {
    import type {MarkdownIt} from 'markdown-it';
    declare const plugin: (md: MarkdownIt) => void;
    export = plugin;
}

declare module 'markdown-it-sub' {
    import type {MarkdownIt} from 'markdown-it';
    declare const plugin: (md: MarkdownIt) => void;
    export = plugin;
}

declare module 'markdown-it-ins' {
    import type {MarkdownIt} from 'markdown-it';
    declare const plugin: (md: MarkdownIt) => void;
    export = plugin;
}

declare module 'uc.micro/categories/P/regex.js' {
    const punctuation: RegExp;
    export = punctuation;
}

declare module 'markdown-it-emoji' {
    import type emoji from 'src/markdown-it/emoji';
    export const full: typeof emoji;
    export const bare: typeof full;
    export const light: typeof full;
}
