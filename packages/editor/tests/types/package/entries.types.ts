import type {ComponentProps} from 'react';

import type {
    DirectiveSyntaxOption,
    DirectiveSyntaxValue,
    FileUploadHandler,
    FileUploadResult,
    Logger,
    MarkdownEditorInstance,
    MarkdownEditorOptions,
    MarkdownEditorViewProps,
    MarkupString,
    RenderPreviewParams,
    SettingItems,
    TabFocusMode,
    ToolbarActionData,
    ToolbarsPreset,
} from '@gravity-ui/markdown-editor';
import type {EditorView} from '@gravity-ui/markdown-editor/cm/view';
import type {CommonEditor} from '@gravity-ui/markdown-editor/common';
import * as ToolbarApi from '@gravity-ui/markdown-editor/common/toolbar';
import {EventEmitter} from '@gravity-ui/markdown-editor/common/utils';
import {type CodeEditor, MarkupEditor} from '@gravity-ui/markdown-editor/markup';
import type {MToolbarData} from '@gravity-ui/markdown-editor/markup/toolbars';
import type {NodeSpec, Schema} from '@gravity-ui/markdown-editor/pm/model';
import {
    type ToolbarItemMarkup,
    type ToolbarItemWysiwyg,
    full,
} from '@gravity-ui/markdown-editor/toolbars';
import {WysiwygEditor, type WysiwygEditorOptions} from '@gravity-ui/markdown-editor/wysiwyg';
import type {
    ActionStorage,
    Extension,
    ExtensionBuilder,
} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import type {WToolbarData} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';
import {TableRole, createTableAdapter} from '@gravity-ui/markdown-editor/wysiwyg/utils';

export function shouldKeepTheEditorLoggerContracts(
    logger: Logger.ILogger,
    editor: MarkdownEditorInstance,
) {
    const options: MarkdownEditorOptions = {logger};
    const receiver: Logger.LogReceiver = editor.logger;
    // @ts-expect-error The public logger receives messages.
    editor.logger.log('message');
    return {options, receiver};
}

export function shouldConfigureTheEditor(
    editor: MarkdownEditorInstance,
    uploadFile: (file: File) => Promise<FileUploadResult>,
) {
    const markup: MarkupString = editor.getValue();
    const tabFocusMode: TabFocusMode = editor.tabFocusMode;
    const handler: FileUploadHandler = uploadFile;
    const options: MarkdownEditorOptions = {
        initial: {markup, tabFocusMode},
        handlers: {uploadFile: handler},
    };
    return options;
}

export function shouldConfigureDirectiveSyntax({directiveSyntax}: RenderPreviewParams) {
    const value: DirectiveSyntaxValue = directiveSyntax.valueFor('yfmCut');
    const option: DirectiveSyntaxOption = {yfmCut: value};
    const options: MarkdownEditorOptions = {experimental: {directiveSyntax: option}};
    return options;
}

export function shouldUseEditorSettingsAndActions(
    editor: MarkdownEditorInstance,
    settingsVisible: SettingItems[],
    onAction: (action: ToolbarActionData) => void,
) {
    editor.on('toolbar-action', onAction);
    const props: MarkdownEditorViewProps = {editor, settingsVisible, stickyToolbar: true};
    return props;
}

export function shouldBuildAModeEditor(options: WysiwygEditorOptions, cm: EditorView) {
    const wysiwyg = new WysiwygEditor(options);
    const schema: Schema = wysiwyg.schema;
    const markup: CommonEditor & CodeEditor = new MarkupEditor(cm);
    return {schema, markup};
}

export function shouldRegisterSpecsAndTableCapabilities(builder: ExtensionBuilder) {
    const extension: Extension = (b) => {
        b.use(BaseSchemaSpecs, {});
    };
    const table: NodeSpec = {
        tableRole: TableRole.Table,
        ...createTableAdapter({table: 'table', row: 'row', cell: 'cell'}),
    };
    builder.use(extension).addNodeSpec('table', () => table);
    return table;
}

export function shouldAcceptModeToolbarItems(markup: MToolbarData, wysiwyg: WToolbarData) {
    const markupItems: ToolbarApi.ToolbarData<CodeEditor> = markup;
    const wysiwygItems: ToolbarApi.ToolbarData<ActionStorage> = wysiwyg;
    const combined: ToolbarsPreset = full;
    const props: Pick<MarkdownEditorViewProps, 'toolbarsPreset'> = {toolbarsPreset: combined};
    return {markupItems, wysiwygItems, props};
}

export function shouldRenderStandaloneToolbars(
    editor: ActionStorage,
    data: WToolbarData,
    markup: MToolbarData,
    focus: () => void,
) {
    const events = new EventEmitter<ToolbarApi.ToolbarEvents>();
    const props = {editor, data, focus, events};
    const propsForToolbar: ComponentProps<typeof ToolbarApi.Toolbar<ActionStorage>> = props;
    const propsForFlex: ComponentProps<typeof ToolbarApi.FlexToolbar<ActionStorage>> = {
        ...props,
        dotsTitle: 'More',
        onAction: focus,
    };
    // @ts-expect-error A toolbar requires an explicit update source.
    const missingEvents: typeof propsForToolbar = {editor, data, focus};
    const renderToolbar = ToolbarApi.Toolbar;
    // @ts-expect-error Markup actions require a markup editor.
    renderToolbar({...props, data: markup});
    return {propsForToolbar, propsForFlex, missingEvents};
}

export function shouldExposeToolbarControls(
    context: ReturnType<typeof ToolbarApi.useToolbarContext<ActionStorage>>,
) {
    const editor: ActionStorage = context.editor;
    context.onAction('test', {source: 'toolbar'});
    const events: ToolbarApi.ToolbarProps<ActionStorage>['events'] = context.events;
    const button: ComponentProps<typeof ToolbarApi.ToolbarButtonView> = {
        title: 'Focus',
        children: 'Focus',
        enabled: true,
        active: false,
        onClick: context.focus,
    };
    return {button, editor, events};
}

export function shouldHideToolbarInternals(api: typeof ToolbarApi) {
    // @ts-expect-error The toolbar owns its provider.
    const toolbarProvider = api.ToolbarProvider;
    // @ts-expect-error Configure single buttons through toolbar data.
    const toolbarButton = api.ToolbarButton;
    // @ts-expect-error Configure groups through toolbar data.
    const toolbarButtonGroup = api.ToolbarButtonGroup;
    // @ts-expect-error Configure list buttons through toolbar data.
    const toolbarListButton = api.ToolbarListButton;
    return {toolbarProvider, toolbarButton, toolbarButtonGroup, toolbarListButton};
}

export function shouldRejectRemovedCustomToolbarOptions(
    raw: ToolbarApi.ToolbarReactComponentData<unknown>,
    markup: ToolbarItemMarkup<ToolbarApi.ToolbarDataType.ReactComponent>,
    wysiwyg: ToolbarItemWysiwyg<ToolbarApi.ToolbarDataType.ReactComponent>,
) {
    return {
        // @ts-expect-error Custom controls subscribe to updates when needed.
        raw: raw.noRerenderOnUpdate,
        // @ts-expect-error Markup controls use the same contract.
        markup: markup.noRerenderOnUpdate,
        // @ts-expect-error WYSIWYG controls use the same contract.
        wysiwyg: wysiwyg.noRerenderOnUpdate,
        // @ts-expect-error Use ReactComponent for custom controls.
        node: ToolbarApi.ToolbarDataType.ReactNode,
        // @ts-expect-error Use ReactComponent for custom controls.
        nodeFn: ToolbarApi.ToolbarDataType.ReactNodeFn,
    };
}
