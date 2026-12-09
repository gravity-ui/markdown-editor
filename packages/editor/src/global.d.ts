declare const __VERSION__: string;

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

declare module 'markdown-it-emoji' {
    import type emoji from 'src/markdown-it/emoji';
    export const full: typeof emoji;
    export const bare: typeof full;
    export const light: typeof full;
}
