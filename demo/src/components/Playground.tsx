import {type CSSProperties, memo, useCallback, useEffect, useMemo, useState} from 'react';

import type {EmbeddingMode} from '@diplodoc/html-extension';
import {htmlBlockDefaultSanitizer} from '@diplodoc/html-extension';
import {
    type DirectiveSyntaxValue,
    type FileUploadHandler,
    Logger2,
    type MarkdownEditorMode,
    MarkdownEditorView,
    type MarkdownEditorViewProps,
    type MarkupString,
    NumberInput,
    type RenderPreview,
    type TabFocusMode,
    type ToolbarsPreset,
    type UseMarkdownEditorProps,
    type WysiwygPlaceholderOptions,
    type YfmMods,
    logger,
    useMarkdownEditor,
} from '@gravity-ui/markdown-editor';
import type {ToolbarActionData} from '@gravity-ui/markdown-editor/_/bundle/Editor.js';
import type {SettingItems} from '@gravity-ui/markdown-editor/_/bundle/settings/index.js';
import type {Extension} from '@gravity-ui/markdown-editor/cm/state';
import {FoldingHeading} from '@gravity-ui/markdown-editor/extensions/additional/FoldingHeading/index.js';
import {Mermaid} from '@gravity-ui/markdown-editor/extensions/additional/Mermaid/index.js';
import {YfmHtmlBlock} from '@gravity-ui/markdown-editor/extensions/additional/YfmHtmlBlock/index.js';
import {Button as ButtonExtension} from '@gravity-ui/markdown-editor-banner-extension';
import {LatexExtension} from '@gravity-ui/markdown-editor-latex-extension';
import {YfmPageConstructorExtension} from '@gravity-ui/markdown-editor-page-constructor-extension';
import {Button, DropdownMenu} from '@gravity-ui/uikit';

import {htmlBlockTemplates} from '../defaults/html-templates';
import {playgroundToolbarsPreset} from '../defaults/toolbars';
import {seedYfmHtmlConstructorTemplates} from '../defaults/yfm-html-constructor';
import {useLogs} from '../hooks/useLogs';
import useYfmHtmlBlockStyles from '../hooks/useYfmHtmlBlockStyles';
import {randomDelay} from '../utils/delay';
import {parseInsertedUrlAsImage} from '../utils/imageUrl';
import {updateLocation} from '../utils/location';

import {PlaygroundLayout, b} from './PlaygroundLayout';
import {SplitModePreviewLazy} from './SplitModePreviewLazy';

const fileUploadHandler: FileUploadHandler = async (file) => {
    console.info('[Playground] Uploading file: ' + file.name);
    await randomDelay(1000, 3000);
    return {url: URL.createObjectURL(file)};
};

seedYfmHtmlConstructorTemplates();

export type PlaygroundProps = {
    mobile?: boolean;
    tableCellSelection?: boolean;
    initial?: MarkupString;
    syncMarkupToUrl?: boolean;
    allowHTML?: boolean;
    settingsVisible?: boolean | SettingItems[];
    initialEditor?: MarkdownEditorMode;
    initialTabFocusMode?: TabFocusMode;
    preserveEmptyRows?: boolean;
    breaks?: boolean;
    linkify?: boolean;
    linkifyTlds?: string | string[];
    placeholderOptions?: WysiwygPlaceholderOptions;
    sanitizeHtml?: boolean;
    prepareRawMarkup?: boolean;
    splitModeOrientation?: 'horizontal' | 'vertical' | false;
    searchPanel?: boolean;
    stickyToolbar?: boolean;
    devTools?: boolean;
    initialSplitModeEnabled?: boolean;
    renderPreviewDefined?: boolean;
    height?: CSSProperties['height'];
    width?: CSSProperties['width'];
    markupConfigExtensions?: Extension[];
    toolbarsPreset?: ToolbarsPreset;
    onChangeEditorType?: (mode: MarkdownEditorMode) => void;
    onChangeSplitModeEnabled?: (splitModeEnabled: boolean) => void;
    directiveSyntax?: DirectiveSyntaxValue;
    disabledHTMLBlockModes?: EmbeddingMode[];
    disableMarkdownItAttrs?: boolean;
    markupParseHtmlOnPaste?: boolean;
    style?: React.CSSProperties;
    storyAdditionalControls?: Record<string, any>;
    yfmMods?: YfmMods;
} & Pick<UseMarkdownEditorProps, 'experimental' | 'wysiwygConfig'> &
    Pick<
        MarkdownEditorViewProps,
        'enableSubmitInPreview' | 'hidePreviewAfterSubmit' | 'contenteditableAttributes'
    >;

logger.setLogger({
    // eslint-disable-next-line no-console
    log: (...data) => console.log('[Deprecated logger]', ...data),
    info: (...data) => console.info('[Deprecated logger]', ...data),
    warn: (...data) => console.warn('[Deprecated logger]', ...data),
    error: (...data) => console.error('[Deprecated logger]', ...data),
    metrics: (...data) => console.info('[Deprecated logger]', ...data),
    action: (data) => console.info(`[Deprecated logger] Action: ${data.action}`, data),
});

export const Playground = memo<PlaygroundProps>((props) => {
    const {
        mobile,
        tableCellSelection,
        initial,
        syncMarkupToUrl = true,
        initialEditor,
        initialTabFocusMode,
        initialSplitModeEnabled,
        settingsVisible,
        allowHTML,
        breaks,
        linkify,
        preserveEmptyRows,
        linkifyTlds,
        sanitizeHtml,
        prepareRawMarkup,
        splitModeOrientation,
        searchPanel,
        stickyToolbar,
        devTools,
        renderPreviewDefined,
        height,
        width,
        wysiwygConfig,
        toolbarsPreset,
        markupConfigExtensions,
        placeholderOptions,
        enableSubmitInPreview,
        hidePreviewAfterSubmit,
        contenteditableAttributes,
        experimental,
        directiveSyntax,
        disabledHTMLBlockModes,
        disableMarkdownItAttrs,
        markupParseHtmlOnPaste,
        style,
        storyAdditionalControls,
        yfmMods,
    } = props;
    const [editorMode, setEditorMode] = useState<MarkdownEditorMode>(initialEditor ?? 'wysiwyg');
    const [previewVisible, setPreviewVisible] = useState(false);
    const [mdRaw, setMdRaw] = useState<MarkupString>(initial || '');
    const [headingEdit, setHeadingEdit] = useState<{line: number; source: MarkupString} | null>(
        null,
    );

    useEffect(() => {
        if (!syncMarkupToUrl) return undefined;
        const timeout = setTimeout(() => updateLocation(mdRaw), 500);
        return () => clearTimeout(timeout);
    }, [mdRaw, syncMarkupToUrl]);

    const htmlRuntimeConfig = useMemo(
        () => ({disabledModes: disabledHTMLBlockModes}),
        [disabledHTMLBlockModes],
    );
    const renderPreview = useCallback<RenderPreview>(
        ({getValue, md, directiveSyntax}) => (
            <SplitModePreviewLazy
                getValue={getValue}
                allowHTML={md.html}
                linkify={md.linkify}
                linkifyTlds={md.linkifyTlds}
                breaks={md.breaks}
                needToSanitizeHtml={sanitizeHtml}
                pluginsOptions={{
                    directiveSyntax,
                    table_ignoreSplittersInBlockMath: true,
                    table_ignoreSplittersInInlineMath: true,
                }}
                disableMarkdownItAttrs={disableMarkdownItAttrs}
                htmlRuntimeConfig={htmlRuntimeConfig}
                onHeadingEdit={(line, source) => setHeadingEdit({line, source})}
            />
        ),
        [sanitizeHtml, htmlRuntimeConfig, disableMarkdownItAttrs],
    );

    const logger = useMemo(() => new Logger2().nested({env: 'playground'}), []);
    useLogs(logger);

    const mdEditor = useMarkdownEditor(
        {
            logger,
            mobile,
            preset: 'full',
            wysiwygConfig: {
                tableCellSelection: wysiwygConfig?.tableCellSelection ?? tableCellSelection,
                placeholderOptions,
                disableMarkdownAttrs: disableMarkdownItAttrs,
                extensions: (builder) => {
                    builder
                        .use(LatexExtension, {
                            loadRuntimeScript: () => {
                                import(
                                    /* webpackChunkName: "latex-runtime" */ '@diplodoc/latex-extension/runtime'
                                );
                                import(
                                    // @ts-expect-error // no types for styles
                                    /* webpackChunkName: "latex-styles" */ '@diplodoc/latex-extension/runtime/styles'
                                );
                            },
                        })
                        .use(Mermaid, {
                            loadRuntimeScript: () => {
                                import(
                                    /* webpackChunkName: "mermaid-runtime" */ '@diplodoc/mermaid-extension/runtime'
                                );
                            },
                            autoSave: {
                                enabled: storyAdditionalControls?.mermaidAutoSaveEnabled ?? true,
                                delay: storyAdditionalControls?.mermaidAutoSaveDelay ?? 1000,
                            },
                            theme: {dark: 'dark', light: 'forest'},
                        })
                        .use(YfmPageConstructorExtension, {
                            autoSave: {
                                enabled:
                                    storyAdditionalControls?.yfmPageConstructorAutoSaveEnabled ??
                                    true,
                                delay:
                                    storyAdditionalControls?.yfmPageConstructorAutoSaveDelay ??
                                    1000,
                            },
                        })
                        .use(FoldingHeading)
                        .use(ButtonExtension)
                        .use(YfmHtmlBlock, {
                            useConfig: useYfmHtmlBlockStyles,
                            sanitize: htmlBlockDefaultSanitizer,
                            autoSave: {
                                enabled:
                                    storyAdditionalControls?.yfmHtmlBlockAutoSaveEnabled ?? true,
                                delay: storyAdditionalControls?.yfmHtmlBlockAutoSaveDelay ?? 1000,
                            },
                            templates: {
                                items: htmlBlockTemplates,
                                showButton: true,
                                allowAdd: true,
                            },
                            constructor: {
                                scopeStyles: true,
                                templates: {
                                    showButton: true,
                                    allowAdd: true,
                                },
                            },
                            editablePreview: true,
                            head: `
                        <base target="_blank" />
                        <style>
                            html, body {
                                margin: 0;
                                padding: 0;
                            }
                        </style
                    `,
                        });
                    if (wysiwygConfig?.extensions) builder.use(wysiwygConfig.extensions);
                },
                extensionOptions: {
                    yfmConfigs: {
                        mods: yfmMods,
                    },
                    checkbox: {multiline: true},
                    imgSize: {
                        parseInsertedUrlAsImage,
                    },
                    codeBlock: {
                        lineWrapping: {enabled: true},
                    },
                    yfmTable: {
                        headerRows: true,
                        cellBackground: true,
                        table_ignoreSplittersInBlockCode: true,
                        table_ignoreSplittersInBlockMath: true,
                        table_ignoreSplittersInInlineCode: true,
                        table_ignoreSplittersInInlineMath: true,
                    },
                    ...wysiwygConfig?.extensionOptions,
                },
            },
            md: {
                html: allowHTML,
                linkify,
                linkifyTlds,
                breaks: breaks ?? true,
            },
            initial: {
                markup: mdRaw,
                mode: editorMode,
                toolbarVisible: true,
                tabFocusMode: initialTabFocusMode,
                splitModeEnabled: initialSplitModeEnabled,
            },
            handlers: {
                uploadFile: fileUploadHandler,
            },
            experimental: {
                tabFocusMode: true,
                directiveSyntax,
                preserveEmptyRows,
                prepareRawMarkup: prepareRawMarkup
                    ? (value) => '**prepare raw markup**\n\n' + value
                    : undefined,
                ...experimental,
            },
            markupConfig: {
                parseHtmlOnPaste: true,
                extensions: [...(markupConfigExtensions ?? [])],
                parseInsertedUrlAsImage,
                renderPreview,
                splitMode: splitModeOrientation,
                searchPanel,
            },
        },
        [
            mobile,
            tableCellSelection,
            wysiwygConfig?.tableCellSelection,
            allowHTML,
            linkify,
            linkifyTlds,
            breaks,
            splitModeOrientation,
            searchPanel,
            renderPreviewDefined,
            renderPreview,
            experimental?.needToSetDimensionsForUploadedImages,
            initial,
            initialTabFocusMode,
            experimental?.enableNewImageSizeCalculation,
            experimental?.needToSetDimensionsForUploadedImages,
            experimental?.beforeEditorModeChange,
            experimental?.prepareRawMarkup,
            experimental?.preserveEmptyRows,
            experimental?.tabFocusMode,
            directiveSyntax,
            disableMarkdownItAttrs,
            markupParseHtmlOnPaste,
        ],
    );

    useEffect(() => {
        if (!headingEdit) return;
        if (headingEdit.source !== mdEditor.getValue()) {
            setHeadingEdit(null);
            return;
        }
        if (mdEditor.previewVisible) {
            mdEditor.changePreviewVisible(false);
            if (mdEditor.previewVisible) {
                setHeadingEdit(null);
            }
            return;
        }
        mdEditor.moveCursor({line: headingEdit.line});
        mdEditor.focus();
        setHeadingEdit(null);
    }, [headingEdit, mdEditor, previewVisible]);

    useEffect(() => {
        function onCancel() {
            alert('Editor: cancel');
            return true;
        }
        function onSubmit() {
            alert('Editor: submit');
            return true;
        }
        function onChange() {
            setMdRaw(mdEditor.getValue());
        }
        function onChangeEditorType({mode}: {mode: MarkdownEditorMode}) {
            props.onChangeEditorType?.(mode);
            setEditorMode(mode);
        }
        const onToolbarAction = ({id, editorMode: type}: ToolbarActionData) => {
            console.info(`The '${id}' action is performed in the ${type}-editor.`);
        };
        function onChangeSplitModeEnabled({splitModeEnabled}: {splitModeEnabled: boolean}) {
            props.onChangeSplitModeEnabled?.(splitModeEnabled);
            console.info(`Split mode enabled: ${splitModeEnabled}`);
        }
        function onChangeToolbarVisibility({visible}: {visible: boolean}) {
            console.info('Toolbar visible: ' + visible);
        }
        function onChangePreviewVisible({visible}: {visible: boolean}) {
            setPreviewVisible(visible);
            console.info(`Preview visible: ${visible}`);
        }

        mdEditor.on('cancel', onCancel);
        mdEditor.on('submit', onSubmit);
        mdEditor.on('change', onChange);
        mdEditor.on('toolbar-action', onToolbarAction);
        mdEditor.on('change-editor-mode', onChangeEditorType);
        mdEditor.on('change-split-mode-enabled', onChangeSplitModeEnabled);
        mdEditor.on('change-toolbar-visibility', onChangeToolbarVisibility);
        mdEditor.on('change-preview-visible', onChangePreviewVisible);

        return () => {
            mdEditor.off('cancel', onCancel);
            mdEditor.off('submit', onSubmit);
            mdEditor.off('change', onChange);
            mdEditor.off('toolbar-action', onToolbarAction);
            mdEditor.off('change-editor-mode', onChangeEditorType);
            mdEditor.off('change-split-mode-enabled', onChangeSplitModeEnabled);
            mdEditor.off('change-toolbar-visibility', onChangeToolbarVisibility);
            mdEditor.off('change-preview-visible', onChangePreviewVisible);
        };
    }, [mdEditor]);

    return (
        <PlaygroundLayout
            style={style}
            editor={mdEditor}
            devTools={devTools}
            viewHeight={height}
            viewWidth={width}
            view={({className}) => (
                <MarkdownEditorView
                    autofocus
                    className={className}
                    qa="demo-md-editor"
                    stickyToolbar={Boolean(stickyToolbar)}
                    toolbarsPreset={toolbarsPreset ?? playgroundToolbarsPreset}
                    settingsVisible={settingsVisible}
                    editor={mdEditor}
                    enableSubmitInPreview={enableSubmitInPreview}
                    hidePreviewAfterSubmit={hidePreviewAfterSubmit}
                    contenteditableAttributes={contenteditableAttributes}
                />
            )}
            actions={() => (
                <>
                    <DropdownMenu
                        size="s"
                        switcher={
                            <Button size="s" view="flat">
                                isEmpty: {String(mdEditor.isEmpty())}
                            </Button>
                        }
                    >
                        <DropdownMenu.Item
                            text="Clear"
                            action={() => {
                                mdEditor.clear();
                                mdEditor.focus();
                            }}
                        />
                        <DropdownMenu.Item
                            text="Append"
                            action={() => {
                                mdEditor.append('> append');
                                mdEditor.focus();
                            }}
                        />
                        <DropdownMenu.Item
                            text="Prepend"
                            action={() => {
                                mdEditor.prepend('> prepend');
                                mdEditor.focus();
                            }}
                        />
                        <DropdownMenu.Item
                            text="Replace"
                            action={() => {
                                mdEditor.replace('> replace');
                                mdEditor.focus();
                            }}
                        />
                        <DropdownMenu.Item
                            text="Insert"
                            action={() => {
                                mdEditor.insert('> insert');
                                mdEditor.focus();
                            }}
                        />
                        <DropdownMenu.Item
                            text="Insert(inline)"
                            action={() => {
                                mdEditor.insert('insert(inline)');
                                mdEditor.focus();
                            }}
                        />
                        <DropdownMenu.Item
                            text="Move cursor to start"
                            action={() => {
                                mdEditor.moveCursor('start');
                                mdEditor.focus();
                            }}
                        />
                        <DropdownMenu.Item
                            text="Move cursor to end"
                            action={() => {
                                mdEditor.moveCursor('end');
                                mdEditor.focus();
                            }}
                        />
                        <DropdownMenu.Item
                            text="Move to line"
                            action={() => {
                                mdEditor.moveCursor({line: 115});
                                mdEditor.focus();
                            }}
                        />
                        {editorMode === 'markup' && (
                            <DropdownMenu.Item
                                text={`Toggle Preview (${previewVisible ? 'on' : 'off'})`}
                                action={() => {
                                    mdEditor.changePreviewVisible();
                                }}
                            />
                        )}
                    </DropdownMenu>
                    {mdEditor.currentMode === 'markup' && (
                        <MoveToLine
                            onClick={(line) => {
                                if (typeof line !== 'number' || Number.isNaN(line)) return;
                                mdEditor.moveCursor({line});
                                mdEditor.focus();
                            }}
                        />
                    )}
                </>
            )}
        />
    );
});

Playground.displayName = 'Playground';

function MoveToLine({onClick}: {onClick: (value: number | undefined) => void}) {
    const [line, setLine] = useState<number | undefined>(0);

    return (
        <div className={b('move-to-line')}>
            <NumberInput
                size="s"
                value={line}
                onUpdate={setLine}
                min={0}
                className={b('move-to-line-input')}
            />
            <Button size="s" onClick={() => onClick(line)}>
                Move to line
            </Button>
        </div>
    );
}
