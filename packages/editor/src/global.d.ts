declare const __VERSION__: string;

declare module 'markdown-it-deflist' {
    import type {PluginSimple} from 'markdown-it';
    declare const plugin: PluginSimple;
    export = plugin;
}

declare module 'markdown-it-mark' {
    import type {PluginSimple} from 'markdown-it';
    declare const plugin: PluginSimple;
    export = plugin;
}

declare module 'markdown-it-sub' {
    import type {PluginSimple} from 'markdown-it';
    declare const plugin: PluginSimple;
    export = plugin;
}

declare module 'markdown-it-ins' {
    import type {PluginSimple} from 'markdown-it';
    declare const plugin: PluginSimple;
    export = plugin;
}

declare module 'uc.micro/categories/P/regex.js' {
    const punctuation: RegExp;
    export = punctuation;
}
