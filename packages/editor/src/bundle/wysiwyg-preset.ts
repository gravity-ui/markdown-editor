import type {Node} from 'prosemirror-model';

import {Action as A, formatter as f} from 'src/common/shortcuts';
import type {DirectiveSyntaxContext} from 'src/common/utils/directive';
import type {TabFocusModeState} from 'src/common/utils/tab-focus-mode';
import type {FileUploadHandler} from 'src/common/utils/upload';
import {i18n as i18nPlaceholder} from 'src/i18n/placeholder';
import type {ExtensionAuto} from 'src/wysiwyg/core';
import {
    BehaviorPreset,
    type BehaviorPresetOptions,
    type CommandMenuOptions,
    type SelectionContextOptions,
} from 'src/wysiwyg/extensions/behavior';
import {
    EditorModeKeymap,
    type EditorModeKeymapOptions,
} from 'src/wysiwyg/extensions/behavior/EditorModeKeymap';
import {TabFocusMode} from 'src/wysiwyg/extensions/behavior/TabFocusMode';
import {BaseNode, YfmHeadingAttr, YfmNoteNode} from 'src/wysiwyg/extensions/specs';
import {CommonMarkPreset, type CommonMarkPresetOptions} from 'src/wysiwyg/presets/commonmark';
import {DefaultPreset, type DefaultPresetOptions} from 'src/wysiwyg/presets/default';
import {FullPreset, type FullPresetOptions} from 'src/wysiwyg/presets/full';
import {YfmPreset, type YfmPresetOptions} from 'src/wysiwyg/presets/yfm';
import {ZeroPreset, type ZeroPresetOptions} from 'src/wysiwyg/presets/zero';

import {emojiDefs} from './emoji';
import type {MarkdownEditorPreset, WysiwygPlaceholderOptions} from './preset-base-types';
import {getTabFocusModeAttributes} from './shared/tab-focus-mode-attributes';
import {createSelectionToolbarConfig, createSlashToolbarConfig} from './toolbars/contextual';

const DEFAULT_IGNORED_KEYS = ['Tab', 'Shift-Tab'] as const;

export type ExtensionsOptions = Omit<BehaviorPresetOptions, 'commandMenu' | 'selectionContext'> &
    FullPresetOptions & {
        commandMenu?: Omit<CommandMenuOptions, 'actions'>;
        selectionContext?: Omit<SelectionContextOptions, 'config'>;
    };

export type BundlePresetOptions = ExtensionsOptions &
    EditorModeKeymapOptions & {
        preset: MarkdownEditorPreset;
        mdBreaks?: boolean;
        preserveEmptyRows?: boolean;
        fileUploadHandler?: FileUploadHandler;
        placeholderOptions?: WysiwygPlaceholderOptions;
        /**
         * If we need to set dimensions for uploaded images
         * @default false
         */
        needToSetDimensionsForUploadedImages?: boolean;
        enableNewImageSizeCalculation?: boolean;
        directiveSyntax: DirectiveSyntaxContext;
        tabFocusMode?: TabFocusModeState;
        mobile?: boolean;
        searchPanel: boolean;
    };

declare global {
    namespace WysiwygEditor {
        interface Context {
            directiveSyntax: DirectiveSyntaxContext;
            fileUploadHandler: FileUploadHandler;
        }
    }
}

export const BundlePreset: ExtensionAuto<BundlePresetOptions> = (builder, opts) => {
    builder.context.set('directiveSyntax', opts.directiveSyntax);
    if (opts.fileUploadHandler) builder.context.set('fileUploadHandler', opts.fileUploadHandler);

    const dropCursor: NonNullable<BundlePresetOptions['cursor']>['dropOptions'] = {
        color: 'var(--g-color-line-brand)',
        width: 2,
    };

    const zeroOptions: BehaviorPresetOptions & ZeroPresetOptions = {
        ...opts,
        baseStyles: {
            attributes: {
                // for disable setting attrs inside pm-view from floating-ui from uikit
                // see https://github.com/floating-ui/floating-ui/discussions/3213
                // and https://github.com/floating-ui/floating-ui/pull/3202
                'aria-live': '',
                ...opts.baseStyles?.attributes,
            },
        },
        cursor: {dropOptions: dropCursor},
        search: opts.searchPanel
            ? {
                  editorSelector: '.g-md-editor-component',
                  anchorSelector: '.g-md-search-wysiwyg-anchor',
              }
            : undefined,
        clipboard: {pasteFileHandler: opts.fileUploadHandler, ...opts.clipboard},
        selectionContext: {...opts.selectionContext, config: createSelectionToolbarConfig('zero')},
        commandMenu: {...opts.commandMenu, actions: createSlashToolbarConfig('zero')},
        history: {undoKey: f.toPM(A.Undo), redoKey: f.toPM(A.Redo), ...opts.history},
        baseSchema: {
            paragraphKey: f.toPM(A.Text),
            paragraphPlaceholder: (node: Node, parent?: Node | null) => {
                const {value, behavior} = opts.placeholderOptions || {};

                const emptyEntries = {
                    'empty-row': !node.text,
                    'empty-row-top-level': !node.text && parent?.type.name === BaseNode.Doc,
                    'empty-doc':
                        !node.text && parent?.type.name === BaseNode.Doc && parent.childCount === 1,
                };

                const showPlaceholder = emptyEntries[behavior || 'empty-doc'];

                if (!showPlaceholder) return null;

                return typeof value === 'function'
                    ? value()
                    : (value ?? i18nPlaceholder(opts.mobile ? 'doc_empty_mobile' : 'doc_empty'));
            },
            preserveEmptyRows: opts.preserveEmptyRows,
            ...opts.baseSchema,
        },
    };
    const commonMarkOptions: BehaviorPresetOptions & CommonMarkPresetOptions = {
        ...zeroOptions,
        selectionContext: {
            ...opts.selectionContext,
            config: createSelectionToolbarConfig('commonmark'),
        },
        commandMenu: {...opts.commandMenu, actions: createSlashToolbarConfig('commonmark')},
        breaks: {
            preferredBreak: (opts.mdBreaks ? 'soft' : 'hard') as 'soft' | 'hard',
            ...opts.breaks,
        },
        bold: {boldKey: f.toPM(A.Bold), ...opts.bold},
        italic: {italicKey: f.toPM(A.Italic), ...opts.italic},
        code: {codeKey: f.toPM(A.Code), ...opts.code},
        codeBlock: {
            codeBlockKey: f.toPM(A.CodeBlock),
            ...opts.codeBlock,
        },
        blockquote: {qouteKey: f.toPM(A.Quote), ...opts.blockquote},
        link: {linkKey: f.toPM(A.Link), ...opts.link},
        lists: {
            ulKey: f.toPM(A.BulletList),
            olKey: f.toPM(A.OrderedList),
            ulInputRules: {plus: false},
            ...opts.lists,
        },
        image: {
            parseInsertedUrlAsImage: opts.imgSize?.parseInsertedUrlAsImage,
        },
    };
    const defaultOptions: BehaviorPresetOptions & DefaultPresetOptions = {
        ...commonMarkOptions,
        selectionContext: {
            ...opts.selectionContext,
            config: createSelectionToolbarConfig('default'),
        },
        commandMenu: {...opts.commandMenu, actions: createSlashToolbarConfig('default')},
        strike: {strikeKey: f.toPM(A.Strike), ...opts.strike},
    };
    const yfmOptions: BehaviorPresetOptions & YfmPresetOptions = {
        ...defaultOptions,
        selectionContext: {...opts.selectionContext, config: createSelectionToolbarConfig('yfm')},
        commandMenu: {...opts.commandMenu, actions: createSlashToolbarConfig('yfm')},
        underline: {underlineKey: f.toPM(A.Underline), ...opts.underline},
        imgSize: {
            imageUploadHandler: opts.fileUploadHandler,
            needToSetDimensionsForUploadedImages: opts.needToSetDimensionsForUploadedImages,
            enableNewImageSizeCalculation: opts.enableNewImageSizeCalculation,
            ...opts.imgSize,
        },
        checkbox: {checkboxLabelPlaceholder: () => i18nPlaceholder('checkbox'), ...opts.checkbox},
        deflist: {
            deflistTermPlaceholder: () => i18nPlaceholder('deflist_term'),
            deflistDescPlaceholder: () => i18nPlaceholder('deflist_desc'),
        },
        yfmCut: {
            yfmCutKey: f.toPM(A.Cut),
            yfmCutTitlePlaceholder: () => i18nPlaceholder('cut_title'),
            yfmCutContentPlaceholder: () => i18nPlaceholder('cut_content'),
            ...opts.yfmCut,
        },
        yfmNote: {
            yfmNoteKey: f.toPM(A.Note),
            yfmNoteTitlePlaceholder: () => i18nPlaceholder('note_title'),
            ...opts.yfmNote,
        },
        yfmTable: {
            yfmTableCellPlaceholder: () => i18nPlaceholder('table_cell'),
            ...opts.yfmTable,
            controls: opts.mobile ? false : opts.yfmTable?.controls,
        },
        yfmFile: {
            fileUploadHandler: opts.fileUploadHandler,
            needToSetDimensionsForUploadedImages: opts.needToSetDimensionsForUploadedImages,
            ...opts.yfmFile,
        },
        yfmHeading: {
            h1Key: f.toPM(A.Heading1),
            h2Key: f.toPM(A.Heading2),
            h3Key: f.toPM(A.Heading3),
            h4Key: f.toPM(A.Heading4),
            h5Key: f.toPM(A.Heading5),
            h6Key: f.toPM(A.Heading6),
            headingPlaceholder: (node: Node) =>
                `${i18nPlaceholder('heading')} ${node.attrs[YfmHeadingAttr.Level]}`, // todo: remove attrs import
            ...opts.yfmHeading,
        },
        placeholder: {
            [YfmNoteNode.NoteContent]: () => i18nPlaceholder('note_content'),
        },
    };
    const fullOptions: BehaviorPresetOptions & FullPresetOptions = {
        ...yfmOptions,
        selectionContext: {...opts.selectionContext, config: createSelectionToolbarConfig('full')},
        commandMenu: {...opts.commandMenu, actions: createSlashToolbarConfig('full')},
        emoji: {defs: emojiDefs, ...opts.emoji},
    };

    const zeroIgnoreActions: A[] = [A.Undo, A.Redo];
    const commonMarkIgnoreActions = zeroIgnoreActions.concat(
        A.Bold,
        A.Italic,
        A.Code,
        A.Link,

        A.Text,
        A.Heading1,
        A.Heading2,
        A.Heading3,
        A.Heading4,
        A.Heading5,
        A.Heading6,

        A.BulletList,
        A.OrderedList,

        A.Quote,
        A.CodeBlock,
    );
    const defaultIgnoreActions = commonMarkIgnoreActions.concat(A.Strike);
    const yfmIgnoreActions = defaultIgnoreActions.concat(
        A.Underline,

        A.Note,
        A.Cut,
    );
    const fullIgnoreActions = yfmIgnoreActions.concat();

    let ignoreActions;

    switch (opts.preset) {
        case 'zero': {
            ignoreActions = zeroIgnoreActions;
            builder.use(BehaviorPreset, zeroOptions).use(ZeroPreset, zeroOptions);
            break;
        }
        case 'commonmark': {
            ignoreActions = commonMarkIgnoreActions;
            builder.use(BehaviorPreset, commonMarkOptions).use(CommonMarkPreset, commonMarkOptions);
            break;
        }
        case 'default': {
            ignoreActions = defaultIgnoreActions;
            builder.use(BehaviorPreset, defaultOptions).use(DefaultPreset, defaultOptions);
            break;
        }
        case 'yfm': {
            ignoreActions = yfmIgnoreActions;
            builder.use(BehaviorPreset, yfmOptions).use(YfmPreset, yfmOptions);
            break;
        }
        default: {
            ignoreActions = fullIgnoreActions;
            builder.use(BehaviorPreset, fullOptions).use(FullPreset, fullOptions);
            break;
        }
    }

    const ignoreKeysList = opts.ignoreKeysList?.slice() ?? [];
    ignoreKeysList.push(...DEFAULT_IGNORED_KEYS);
    for (const action of ignoreActions) {
        const key = f.toPM(action);
        if (key) ignoreKeysList.push(key);
    }

    builder.use(EditorModeKeymap, {
        onSubmit: opts.onSubmit,
        onCancel: opts.onCancel,
        ignoreKeysList,
    });
    if (opts.tabFocusMode) {
        builder.use(TabFocusMode, {
            state: opts.tabFocusMode,
            attributes: getTabFocusModeAttributes,
        });
    }
};
