// public types, re-exported in src/bundle/index.ts

import type {ReactNode} from 'react';

import type {Logger} from 'src/common/logger';
import type {DirectiveSyntaxContext, DirectiveSyntaxOption} from 'src/common/utils/directive';
import type {TabFocusMode} from 'src/common/utils/tab-focus-mode';
import type {FileUploadHandler, ParseInsertedUrlAsImage} from 'src/common/utils/upload';
import type {CreateCodemirrorParams, YfmLangOptions} from 'src/markup/codemirror';
import type {
    EscapeConfig,
    ExtensionWithOptions,
    WysiwygContenteditableAttributes,
} from 'src/wysiwyg/core';

import type {MarkupString} from '../common';
import type {MarkupContenteditableAttributes} from '../markup/codemirror/input-attributes';

import type {ChangeEditorModeOptions} from './editor-public-types';
import type {
    MarkdownEditorMode,
    MarkdownEditorPreset,
    MarkdownEditorSplitMode,
    WysiwygPlaceholderOptions,
} from './preset-base-types';
import type {ExtensionsOptions} from './wysiwyg-preset';

export type {
    MarkdownEditorMode,
    MarkdownEditorPreset,
    MarkdownEditorSplitMode,
    WysiwygPlaceholderOptions,
};
export type {ParseInsertedUrlAsImage};
export type {MarkdownEditorInstance, ChangeEditorModeOptions} from './editor-public-types';
export type {WysiwygContenteditableAttributes, MarkupContenteditableAttributes};

type ModeContenteditableAttributes = {
    wysiwyg: WysiwygContenteditableAttributes;
    markup: MarkupContenteditableAttributes;
};

export type ContenteditableAttributes =
    | WysiwygContenteditableAttributes
    | MarkupContenteditableAttributes
    | ModeContenteditableAttributes;

export type RenderPreviewParams = {
    getValue: () => MarkupString;
    mode: 'preview' | 'split';
    md: Readonly<MarkdownEditorMdOptions>;
    directiveSyntax: Pick<DirectiveSyntaxContext, 'option' | 'valueFor' | 'mdPluginValueFor'>;
};
export type RenderPreview = (params: RenderPreviewParams) => ReactNode;

export type MarkdownEditorMdOptions = {
    /** Parse raw HTML in Markdown. Defaults to false. */
    html?: boolean;
    /** Prefer soft line breaks in WYSIWYG. Defaults to false (hard breaks). */
    breaks?: boolean;
    /** Turn URLs in plain text into links. Defaults to false. */
    linkify?: boolean;
    /** Recognize domains without a protocol, such as example.com, as links. Defaults to true. */
    fuzzyLink?: boolean;
    /** Include user information in automatic URLs, such as https://user@example.org. Defaults to true. */
    urlAuth?: boolean;
    /** Add top-level domains for automatic links. Defaults to the built-in list. */
    linkifyTlds?: string | string[];
};

export type MarkdownEditorInitialOptions = {
    markup?: MarkupString;
    /** Default – wysiwyg */
    mode?: MarkdownEditorMode;
    /** Default – true */
    toolbarVisible?: boolean;
    /**
     * Initial Tab behavior. Used only when experimental.tabFocusMode is enabled.
     * @default indent
     */
    tabFocusMode?: TabFocusMode;
    /**
     * Default – false
     *
     * Note: has no effect if `MarkdownEditorMarkupConfig.splitMode` is set to false or is not set.
     */
    splitModeEnabled?: boolean;
};

export type MarkdownEditorHandlers = {
    /** Pass this handler to allow uploading files from device. */
    uploadFile?: FileUploadHandler;
};

export type MarkdownEditorExperimentalOptions = {
    /**
     * Enables Tab navigation mode, its shortcut, setting, hints and announcements.
     * @default false
     */
    tabFocusMode?: boolean;
    /**
     * If we need to set dimensions for uploaded images
     * @default false
     */
    needToSetDimensionsForUploadedImages?: boolean;
    /**
     * If we need to enable new image size calculations
     * @default false
     */
    enableNewImageSizeCalculation?: boolean;
    /**
     * Called before switching from the markup editor to the wysiwyg editor.
     * You can use it to pre-process the value from the markup editor before it gets into the wysiwyg editor.
     */
    prepareRawMarkup?: (value: MarkupString) => MarkupString;
    beforeEditorModeChange?: (
        options: Pick<ChangeEditorModeOptions, 'mode' | 'reason'>,
    ) => boolean | undefined;
    /**
     * Enables support of directive syntax for diplodoc (YFM) extensions.
     *
     * **Note:** This setting affects parsing of markdown markup and serializing to markdown markup.
     * Be careful with it and use it in consistency with diplodoc/transform and diplodoc-extensions.
     *
     * Before enabling this option, make sure that appropriate versions of diplodoc/transform and diplodoc-extensions are installed.
     *
     * You can pass an object in `key:value` format to provide different behaviour for each extension individually.
     *
     * Values:
     * - 'disabled' – directive syntax is disabled;
     * - 'enabled' – directive syntax is enabled. Syntax of existing blocks is preserved. New blocks will be serialized using old syntax;
     * - 'preserve' – directive syntax is enabled. Syntax of existing blocks is preserved. New blocks will be serialized using directive syntax;
     * - 'overwrite' – existing blocks will be overwritten using directive syntax through serialization;
     * - 'only' – old syntax is disabled, only directive syntax available. Blocks in old syntax will not be parsed.
     *
     * Default value is 'disabled'.
     */
    directiveSyntax?: DirectiveSyntaxOption;
    /**
     * If we need support for empty strings
     * @default false
     */
    preserveEmptyRows?: boolean;
    /**
     * Preserves the original formatting of unmodified blocks,
     * restoring their structure during serialization
     *
     * **Use case:** Maintain consistent markup when switching modes
     *
     * **Note:** Applies to tracked blocks: `yfm_table`
     * @default false
     */
    preserveMarkupFormatting?: boolean;
};

export type MarkdownEditorMarkupConfig = {
    /**
     * Pass the rendering function to preview the markdown content.
     *
     * It is also used for split view rendering.
     *
     * If false is passed, preview will be disabled.
     */
    renderPreview?: RenderPreview;
    /**
     * Pass position of split view.
     *
     * Note: for enable split view, you need to pass renderPreview function too.
     *
     * If false is passed, split view will be disabled.
     */
    splitMode?: MarkdownEditorSplitMode;
    /** Additional extensions for codemirror instance. */
    extensions?: CreateCodemirrorParams['extensions'];
    /** Can be used to disable some of the default extensions */
    disabledExtensions?: CreateCodemirrorParams['disabledExtensions'];
    /** Additional keymaps for codemirror instance */
    keymaps?: CreateCodemirrorParams['keymaps'];
    /** Overrides the default placeholder content. */
    placeholder?: CreateCodemirrorParams['placeholder'];
    /** Enable HTML parsing when pasting content. */
    parseHtmlOnPaste?: boolean;
    /**
     * Additional language data for markdown language in codemirror.
     * Can be used to configure additional autocompletions and others.
     * See more https://codemirror.net/docs/ref/#state.EditorState.languageDataAt
     */
    languageData?: YfmLangOptions['languageData'];
    /** Config for @codemirror/autocomplete https://codemirror.net/docs/ref/#autocomplete.autocompletion%5Econfig */
    autocompletion?: CreateCodemirrorParams['autocompletion'];
    /** Config for tooltips https://codemirror.net/docs/ref/#view.tooltips */
    tooltips?: CreateCodemirrorParams['tooltips'];
    /**
     * The function, used to determine if the pasted text is the image url and should be inserted as an image
     */
    parseInsertedUrlAsImage?: ParseInsertedUrlAsImage;
    /**
     * Show search panel in the editor.
     * @default true
     */
    searchPanel?: boolean;
};

type WysiwygExtensionOptions = Omit<
    ExtensionsOptions,
    'mobile' | 'reactRenderer' | 'tableCellSelection'
>;

export type MarkdownEditorWysiwygConfig = {
    /**
     * Enable cell selection in Markdown and YFM tables.
     * @default false
     */
    tableCellSelection?: boolean;
    /** Additional extensions. They receive the extension options and the editor's mobile mode. */
    extensions?: ExtensionWithOptions<WysiwygExtensionOptions & {mobile: boolean}>;
    /** Options for WYSIWYG extensions. */
    extensionOptions?: WysiwygExtensionOptions;
    escapeConfig?: EscapeConfig;
    placeholderOptions?: WysiwygPlaceholderOptions;
    /**
     * Show search panel in the editor.
     * @default true
     */
    searchPanel?: boolean;
};

export type MarkdownEditorConfig = {
    /**
     * Emoji available in the `full` preset.
     * In WYSIWYG mode, `wysiwygConfig.extensionOptions.emoji` overrides this option.
     */
    emoji?: {
        /** Map of emoji names to symbols. */
        defs?: Record<string, string>;
    };
};

export type MarkdownEditorOptions = {
    /**
     * A set of plug-in extensions.
     * @default 'full'
     */
    preset?: MarkdownEditorPreset;
    /** Markdown parser options */
    md?: MarkdownEditorMdOptions;
    /** Initial values */
    initial?: MarkdownEditorInitialOptions;
    handlers?: MarkdownEditorHandlers;
    experimental?: MarkdownEditorExperimentalOptions;
    /** Options shared by WYSIWYG and markup modes */
    config?: MarkdownEditorConfig;
    /** Options for markup mode */
    markupConfig?: MarkdownEditorMarkupConfig;
    /** Options for wysiwyg mode */
    wysiwygConfig?: MarkdownEditorWysiwygConfig;
    logger?: Logger.ILogger;
};
