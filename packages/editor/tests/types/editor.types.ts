import type {ComponentProps, DependencyList, Ref} from 'react';

import type * as Public from '../../src';
import type {
    ToolbarItem,
    ToolbarItemMarkup,
    ToolbarItemView,
    ToolbarItemWysiwyg,
} from '../../src/bundle/toolbars';
import type {
    FlexToolbarProps,
    ToolbarBaseProps,
    ToolbarDataType,
    ToolbarIconData,
    ToolbarProps,
} from '../../src/common/toolbar';
import type {MToolbarColors} from '../../src/markup/toolbars/components/MToolbarColors';
import type {MToolbarFilePopup} from '../../src/markup/toolbars/components/MToolbarFilePopup';
import type {CommandMenuOptions, SelectionContextOptions} from '../../src/wysiwyg/extensions';
import type {WToolbarTextSelect} from '../../src/wysiwyg/toolbars/components/WToolbarTextSelect';

export function shouldKeepHookArguments(useEditor: typeof Public.useMarkdownEditor) {
    const hook: (
        options: Public.MarkdownEditorOptions,
        deps?: DependencyList,
    ) => Public.MarkdownEditorInstance = useEditor;
    const editor: Public.MarkdownEditorInstance = hook({}, [1, 'dependency']);
    const props: Public.UseMarkdownEditorProps = {};
    hook(props);
    // @ts-expect-error Mobile mode comes from the UIKit provider.
    useEditor({mobile: true});
    // @ts-expect-error Options are required.
    useEditor();
    // @ts-expect-error Dependencies must be a list.
    useEditor({}, 1);
    return editor;
}

export function shouldKeepNestedOptions(logger: Public.Logger.ILogger) {
    const md: Public.MarkdownEditorMdOptions = {
        html: true,
        breaks: false,
        fuzzyLink: false,
        linkifyTlds: ['com'],
    };
    const initial: Public.MarkdownEditorInitialOptions = {
        mode: 'markup',
        markup: '',
        toolbarVisible: false,
        splitModeEnabled: true,
    };
    const handlers: Public.MarkdownEditorHandlers = {uploadFile: async () => ({url: '/file'})};
    const experimental: Public.MarkdownEditorExperimentalOptions = {
        prepareRawMarkup: (value) => value,
        beforeEditorModeChange: ({mode, reason}) => mode === 'markup' || reason === 'manually',
        directiveSyntax: 'preserve',
        preserveEmptyRows: true,
        preserveMarkupFormatting: true,
        needToSetDimensionsForUploadedImages: true,
        enableNewImageSizeCalculation: true,
    };
    const config: Public.MarkdownEditorConfig = {emoji: {defs: {custom: '⭐'}}};
    const markupConfig: Public.MarkdownEditorMarkupConfig = {
        splitMode: 'vertical',
        renderPreview: ({getValue, mode}) => `${mode}: ${getValue()}`,
        placeholder: 'Markdown',
        searchPanel: false,
    };
    const wysiwygConfig: Public.MarkdownEditorWysiwygConfig = {
        placeholderOptions: {value: 'Text', behavior: 'empty-row'},
        searchPanel: false,
        extensionOptions: {emoji: {defs: {custom: '⭐'}}},
    };
    const presets: Public.MarkdownEditorPreset[] = ['zero', 'commonmark', 'default', 'yfm', 'full'];
    const options: Public.MarkdownEditorOptions = {
        md,
        initial,
        handlers,
        experimental,
        config,
        markupConfig,
        wysiwygConfig,
        logger,
        preset: presets[0],
    };
    return options;
}

export function shouldPassTheEditorMobileModeToExtensions() {
    const config: Public.MarkdownEditorWysiwygConfig = {
        extensions: (_builder, options) => {
            const mobile: boolean = options.mobile;
            return mobile;
        },
        extensionOptions: {
            // @ts-expect-error Mobile mode comes from the UIKit provider.
            mobile: true,
        },
    };
    return config;
}

export function shouldKeepOnlyContextualToolbarBehaviorOptions() {
    const config: Public.MarkdownEditorWysiwygConfig = {
        extensionOptions: {
            commandMenu: {nodesIgnoreList: ['paragraph']},
            selectionContext: {placement: 'top', flip: true},
        },
        extensions: (_builder, options) => {
            // @ts-expect-error The view configures slash commands.
            const actions = options.commandMenu?.actions;
            // @ts-expect-error The view configures the selection toolbar.
            const selection = options.selectionContext?.config;
            return {actions, selection};
        },
    };
    const invalid: Public.MarkdownEditorWysiwygConfig = {
        extensionOptions: {
            // @ts-expect-error Use wysiwygSlash on the view.
            commandMenu: {actions: []},
            // @ts-expect-error Use wysiwygSelection on the view.
            selectionContext: {config: []},
        },
    };
    return {config, invalid};
}

export function shouldKeepStandaloneContextualToolbarOptions() {
    const commandMenu: CommandMenuOptions = {actions: []};
    const selectionContext: SelectionContextOptions = {config: []};
    // @ts-expect-error Standalone command menus still require actions.
    const invalid: CommandMenuOptions = {};
    return {commandMenu, selectionContext, invalid};
}

export function shouldConfigureTableCellSelection() {
    const config: Public.MarkdownEditorWysiwygConfig = {tableCellSelection: true};
    const invalid: Public.MarkdownEditorWysiwygConfig = {
        // @ts-expect-error Cell selection is configured outside extensionOptions.
        extensionOptions: {tableCellSelection: true},
    };
    return {config, invalid};
}

export function shouldKeepInstanceMethods(editor: Public.MarkdownEditorInstance) {
    const mode: 'markup' | 'wysiwyg' = editor.currentMode;
    const logger: Public.Logger.LogReceiver = editor.logger;
    const getValue: () => string = editor.getValue;
    const focused: boolean = editor.hasFocus();
    const empty: boolean = editor.isEmpty();
    const previewVisible: boolean = editor.previewVisible;
    const toolbarVisible: boolean = editor.toolbarVisible;
    const results: void[] = [
        editor.focus(),
        editor.setEditorMode('markup', {emit: false}),
        editor.setWysiwygExtensions([(builder) => builder.configureMd((md) => md)]),
        editor.clear(),
        editor.replace('replacement'),
        editor.prepend('before'),
        editor.append('after'),
        editor.insert('here'),
        editor.moveCursor('start'),
        editor.moveCursor('end'),
        editor.moveCursor({line: 0}),
        editor.changePreviewVisible(),
        editor.changePreviewVisible(true),
    ];
    // @ts-expect-error The public logger only receives messages.
    editor.logger.log('message');
    // @ts-expect-error The input logger must also emit messages and create nested loggers.
    const invalidOptions: Public.MarkdownEditorOptions = {logger};
    // @ts-expect-error A cursor position is a named edge or a line object.
    editor.moveCursor(0);
    return {
        mode,
        logger,
        getValue,
        focused,
        empty,
        previewVisible,
        toolbarVisible,
        results,
        invalidOptions,
    };
}

export function shouldKeepEventPayloads(editor: Public.MarkdownEditorInstance) {
    const listener = (payload: null) => payload;
    const onResult: void = editor.on('change', listener);
    const offResult: void = editor.off('change', listener);
    editor.on('cancel', listener);
    editor.on('submit', listener);
    editor.on('change-editor-mode', ({mode}): 'markup' | 'wysiwyg' => mode);
    editor.on('change-toolbar-visibility', ({visible}): boolean => visible);
    editor.on('change-split-mode-enabled', ({splitModeEnabled}): boolean => splitModeEnabled);
    editor.on('change-preview-visible', ({visible}): boolean => visible);
    editor.on('toolbar-action', ({editorMode, id, attrs}) => {
        const mode: 'markup' | 'wysiwyg' = editorMode;
        const action: string = id;
        const custom: typeof attrs = {custom: {value: 1}};
        // @ts-expect-error Check the attribute type before using it as a string.
        const color: string | undefined = attrs?.color;
        return {mode, action, custom, color};
    });
    // @ts-expect-error Change events carry null.
    editor.on('change', (_value: string) => {});
    // @ts-expect-error Event names are checked.
    editor.on('changed', listener);
    return {onResult, offResult};
}

export function shouldKeepTabFocusOptions(mode: 'focus' | 'indent') {
    const tabFocusMode: Public.TabFocusMode = mode;
    const initial: Public.MarkdownEditorInitialOptions = {tabFocusMode};
    const experimental: Public.MarkdownEditorExperimentalOptions = {tabFocusMode: true};
    experimental.tabFocusMode = false;
    const options: Public.MarkdownEditorOptions = {initial, experimental};

    // @ts-expect-error Only supported Tab modes are accepted.
    initial.tabFocusMode = 'invalid';
    // @ts-expect-error Boolean flags cannot be used as initial Tab modes.
    options.initial = {tabFocusMode: true};
    // @ts-expect-error The experimental flag must be a boolean.
    experimental.tabFocusMode = 'focus';
    // @ts-expect-error Numeric flags are not accepted.
    options.experimental = {tabFocusMode: 1};

    return options;
}

export function shouldKeepTabFocusMethods(editor: Public.MarkdownEditorInstance) {
    const publicEditor: Public.MarkdownEditorInstance = editor;
    const tabFocusMode: 'focus' | 'indent' = editor.tabFocusMode;
    const setTabFocusMode: (mode: Public.TabFocusMode) => void = editor.setTabFocusMode;
    const results: void[] = [editor.setTabFocusMode('focus'), editor.setTabFocusMode('indent')];

    // @ts-expect-error The Tab mode getter is read-only.
    publicEditor.tabFocusMode = 'focus';
    // @ts-expect-error Only supported Tab modes are accepted.
    editor.setTabFocusMode('invalid');
    // @ts-expect-error A boolean is not a Tab mode.
    editor.setTabFocusMode(true);
    // @ts-expect-error The Tab mode cannot be null.
    editor.setTabFocusMode(null);
    // @ts-expect-error The Tab mode cannot be undefined.
    editor.setTabFocusMode(undefined);
    // @ts-expect-error A Tab mode is required.
    editor.setTabFocusMode();

    return {tabFocusMode, setTabFocusMode, results};
}

export function shouldKeepTabFocusEventPayload(editor: Public.MarkdownEditorInstance) {
    const listener = (payload: null) => payload;
    const modeListener = (_value: {mode: Public.TabFocusMode}) => {};
    const onResult: void = editor.on('change-tab-focus-mode', (payload) => {
        const value: null = payload;
        return value;
    });
    const offResult: void = editor.off('change-tab-focus-mode', listener);

    // @ts-expect-error Tab mode change events carry null.
    editor.on('change-tab-focus-mode', (_value: string) => {});
    // @ts-expect-error Tab mode change events carry null.
    editor.on('change-tab-focus-mode', modeListener);
    // @ts-expect-error Unsubscription requires a listener for a null payload.
    editor.off('change-tab-focus-mode', modeListener);

    return {onResult, offResult};
}

export function shouldKeepViewAndContextTypes(
    editor: Public.MarkdownEditorInstance,
    api: typeof Public,
) {
    const ref: Ref<HTMLDivElement> = {current: null};
    const props: ComponentProps<typeof Public.MarkdownEditorView> = {
        stickyToolbar: false,
        editor,
        ref,
        qa: 'editor',
        className: 'custom-editor',
        settings: ['mode', 'toolbar', 'split'],
        autofocus: false,
        enableSubmitInPreview: true,
        hidePreviewAfterSubmit: false,
        toolbarsPreset: {items: {}, orders: {}},
    };
    const provider: ComponentProps<typeof Public.MarkdownEditorProvider> = {value: editor};
    provider.value = null;
    const hook: () => Public.MarkdownEditorInstance | null = api.useMarkdownEditorContext;
    // @ts-expect-error stickyToolbar is required.
    const missingSticky: Public.MarkdownEditorViewProps = {editor};
    // @ts-expect-error Use settings instead of settingsVisible.
    props.settingsVisible = false;
    const invalidRef: ComponentProps<typeof Public.MarkdownEditorView> = {
        stickyToolbar: false,
        // @ts-expect-error The forwarded ref refers to a div.
        ref: {current: document.createElement('button')},
    };
    return {props, provider, hook, missingSticky, invalidRef};
}

export function shouldRejectLegacyToolbarConfigs(
    editor: Public.MarkdownEditorInstance,
    api: typeof Public,
) {
    const props: ComponentProps<typeof Public.MarkdownEditorView> = {
        editor,
        stickyToolbar: false,
        // @ts-expect-error Toolbars are configured only through toolbarsPreset.
        wysiwygToolbarConfig: [],
    };
    // @ts-expect-error The legacy toolbar configs are not exported.
    const configs = api.wysiwygToolbarConfigs;
    return {props, configs};
}

export function shouldDefaultToolbarItemsToSingleButtons(icon: ToolbarIconData) {
    const item: ToolbarItem = {view: {icon, title: 'Save'}};
    const button: ToolbarItem<'SingleButton'> = item;
    return button;
}

export function shouldAcceptUnthemedToolbarViews(
    types: typeof ToolbarDataType,
    type: ToolbarDataType,
    icon: ToolbarIconData,
) {
    const list: ToolbarItemView = {type: types.ListButton, title: 'List', icon};
    const dynamic: ToolbarItemView = {type, title: 'Action', icon};
    return {list, dynamic};
}

export function shouldLimitToolbarThemesToSupportedButtons(
    types: typeof ToolbarDataType,
    button: Pick<ToolbarItemView, 'title' | 'icon'>,
) {
    const preset: Public.ToolbarsPreset = {
        items: {
            single: {view: {...button, theme: 'danger'}},
            popup: {view: {...button, type: types.ButtonPopup, theme: 'danger'}},
            // @ts-expect-error List buttons do not render a theme.
            list: {view: {...button, type: types.ListButton, theme: 'danger'}},
        },
        orders: {},
    };
    return preset;
}

export function shouldRejectToolbarControlsFromAnotherMode(
    colors: typeof MToolbarColors,
    file: typeof MToolbarFilePopup,
    text: typeof WToolbarTextSelect,
) {
    // @ts-expect-error Markup controls need a CodeEditor.
    const wysiwyg: ToolbarItemWysiwyg<'ReactComponent'>['component'] = colors;
    // @ts-expect-error Markup popups need a CodeEditor.
    const popup: ToolbarItemWysiwyg<'ButtonPopup'>['renderPopup'] = file;
    // @ts-expect-error WYSIWYG controls need an ActionStorage.
    const markup: ToolbarItemMarkup<'ReactComponent'>['component'] = text;
    return {wysiwyg, popup, markup};
}

export function shouldConfigureToolbarActionsAtTheRoot<E>(
    props: ToolbarProps<E>,
    control: ToolbarBaseProps<E>,
    key: keyof ToolbarBaseProps<E>,
) {
    const focus: () => void = props.focus;
    const editor: E = control.editor;
    const controlKey: 'editor' | 'className' | 'qa' = key;
    props.onAction?.('colorify', {color: 'red'});

    // @ts-expect-error The toolbar callback is onAction.
    const onClick = props.onClick;
    return {editor, focus, onClick, controlKey};
}

type ModeProp = 'mobile' | 'display' | 'disableTooltip' | 'disablePreview' | 'disableHotkey';

export function shouldRejectToolbarModeProps(
    key: Extract<keyof ToolbarProps<unknown> | keyof FlexToolbarProps<unknown>, ModeProp>,
): never {
    return key;
}
