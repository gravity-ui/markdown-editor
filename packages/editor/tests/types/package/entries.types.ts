import {type ReactNode, createElement} from 'react';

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
import {
    ReactRenderStorage,
    type ReactRenderer,
    ReactRendererComponent,
    type ReactRendererComponentProps,
    type RenderStorage,
    type RendererItem,
} from '@gravity-ui/markdown-editor/common/react-utils';
import {
    type ToolbarData,
    ToolbarDataType,
    type ToolbarIconData,
} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ValueOf} from '@gravity-ui/markdown-editor/common/utils';
import {type CodeEditor, MarkupEditor} from '@gravity-ui/markdown-editor/markup';
import type {MToolbarData} from '@gravity-ui/markdown-editor/markup/toolbars';
import type {NodeSpec, Schema} from '@gravity-ui/markdown-editor/pm/model';
import {type ToolbarItem, full} from '@gravity-ui/markdown-editor/toolbars';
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
    settings: SettingItems[],
    onAction: (action: ToolbarActionData) => void,
) {
    editor.on('toolbar-action', onAction);
    const props: MarkdownEditorViewProps = {editor, settings, stickyToolbar: true};
    return props;
}

export function shouldBuildAModeEditor(options: WysiwygEditorOptions, cm: EditorView) {
    const wysiwyg = new WysiwygEditor(options);
    const schema: Schema = wysiwyg.schema;
    const markup: CommonEditor & CodeEditor = new MarkupEditor(cm);
    return {schema, markup};
}

export function shouldUseTheSharedReactRenderer() {
    const renderStorage = new ReactRenderStorage();
    const renderer: ReactRenderer = renderStorage;
    const item: RendererItem = renderer.createItem('test', () => null);
    const storage: RenderStorage<ReactNode> = renderStorage;
    const props: ReactRendererComponentProps = {storage};
    return {item, element: createElement(ReactRendererComponent, props)};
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
    const markupItems: ToolbarData<CodeEditor> = markup;
    const wysiwygItems: ToolbarData<ActionStorage> = wysiwyg;
    const combined: ToolbarsPreset = full;
    const props: Pick<MarkdownEditorViewProps, 'toolbarsPreset'> = {toolbarsPreset: combined};
    return {markupItems, wysiwygItems, props};
}

export function shouldAcceptToolbarItemNames(icon: ToolbarIconData) {
    const list: ToolbarItem<'ListButton'> = {
        view: {type: ToolbarDataType.ListButton, title: 'List', icon, withArrow: true},
    };
    const item: ToolbarItem<ToolbarDataType> = list;
    // @ts-expect-error The old list button name is no longer valid.
    const legacy: ToolbarDataType = 'list-b';
    return {item, legacy};
}

export function shouldInferObjectValues() {
    const actions = {Save: 'save', Cancel: 'cancel'} as const;
    type Action = ValueOf<typeof actions>;
    const save: Action = actions.Save;
    // @ts-expect-error A key is not an action value.
    const invalid: Action = 'Save';
    return {save, invalid};
}
