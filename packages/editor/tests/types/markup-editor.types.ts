import type {ComponentProps, DependencyList, Ref} from 'react';

import type * as Public from 'src/index';

export function shouldRequireOptions(useEditor: typeof Public.useMarkdownMarkupEditor) {
    const hook: (
        options: Public.MarkdownMarkupEditorOptions,
        deps?: DependencyList,
    ) => Public.MarkdownMarkupEditorInstance = useEditor;
    const editor: Public.MarkdownMarkupEditorInstance = hook({}, [1, 'dependency']);
    // @ts-expect-error Options are required.
    useEditor();
    // @ts-expect-error Dependencies must be a list.
    useEditor({}, 1);
    return editor;
}

export function shouldKeepApplicableOptions(logger: Public.Logger2.ILogger) {
    const options: Public.MarkdownMarkupEditorOptions = {
        preset: 'full',
        md: {html: true, breaks: false, linkifyTlds: ['com']},
        initial: {markup: '', toolbarVisible: false, splitModeEnabled: true, tabFocusMode: 'focus'},
        handlers: {uploadFile: async () => ({url: '/file'})},
        config: {emoji: {defs: {custom: '⭐'}}},
        experimental: {
            directiveSyntax: 'preserve',
            preserveEmptyRows: true,
            preserveMarkupFormatting: true,
            tabFocusMode: true,
            needToSetDimensionsForUploadedImages: true,
            enableNewImageSizeCalculation: true,
        },
        markupConfig: {
            splitMode: 'vertical',
            renderPreview: ({getValue, mode, md, directiveSyntax}) => {
                const text: string = getValue();
                const layout: 'preview' | 'split' = mode;
                const previewOptions = md;
                const syntax: Public.RenderPreviewParams['directiveSyntax'] = directiveSyntax;
                // @ts-expect-error Preview receives readonly Markdown options.
                previewOptions.html = false;
                return [layout, text, String(previewOptions.breaks), String(syntax.option)];
            },
            placeholder: 'Text',
            searchPanel: true,
            extensions: [],
            disabledExtensions: {history: true},
            keymaps: [{key: 'Enter', run: () => true}],
            languageData: [],
            autocompletion: {activateOnTyping: true},
            tooltips: {position: 'absolute'},
            parseHtmlOnPaste: true,
        },
        logger,
        mobile: true,
    };
    const presets: Public.MarkdownMarkupEditorOptions['preset'][] = [
        'zero',
        'commonmark',
        'default',
        'yfm',
        'full',
    ];
    return {options, presets};
}

export function shouldRejectForeignOptions(useEditor: typeof Public.useMarkdownMarkupEditor) {
    // @ts-expect-error Markup does not accept WYSIWYG configuration.
    useEditor({wysiwygConfig: {searchPanel: false}});
    // @ts-expect-error A standalone editor has no initial mode.
    useEditor({initial: {mode: 'wysiwyg'}});
    // @ts-expect-error Standalone editors do not switch modes.
    useEditor({experimental: {beforeEditorModeChange: () => true}});
    // @ts-expect-error Standalone editors do not prepare mode transitions.
    useEditor({experimental: {prepareRawMarkup: (value: string) => value}});
}

export function shouldAcceptWiderStructuralOptions(options: Public.MarkdownEditorOptions) {
    const standalone: Public.MarkdownMarkupEditorOptions = options;
    return standalone;
}

export function shouldKeepDocumentOperations(editor: Public.MarkdownMarkupEditorInstance) {
    const getValue: () => string = editor.getValue;
    const focused: boolean = editor.hasFocus();
    const empty: boolean = editor.isEmpty();
    const toolbarVisible: boolean = editor.toolbarVisible;
    const logger: Public.Logger2.LogReceiver = editor.logger;
    const results: void[] = [
        editor.focus(),
        editor.clear(),
        editor.replace('replacement'),
        editor.prepend('before'),
        editor.append('after'),
        editor.insert('here'),
        editor.moveCursor('start'),
        editor.moveCursor('end'),
        editor.moveCursor({line: 0}),
    ];
    const api = editor;
    // @ts-expect-error Toolbar visibility is read-only.
    api.toolbarVisible = false;
    // @ts-expect-error The public logger only receives messages.
    editor.logger.log('message');
    // @ts-expect-error The input logger must also emit messages.
    const options: Public.MarkdownMarkupEditorOptions = {logger};
    return {getValue, focused, empty, toolbarVisible, logger, results, options};
}

export function shouldHideOwnerAndForeignCapabilities(editor: Public.MarkdownMarkupEditorInstance) {
    // @ts-expect-error Runtime mode identity is internal.
    const currentMode = editor.currentMode;
    // @ts-expect-error Mode activity is not public.
    const isActive = editor.isActive;
    // @ts-expect-error A standalone editor cannot switch modes.
    editor.setEditorMode('markup');
    // @ts-expect-error Split mode is controlled by the settings UI.
    editor.changeSplitModeEnabled({splitModeEnabled: true});
    // @ts-expect-error The hook owns destruction.
    editor.destroy();
    // @ts-expect-error Native engines are private.
    const markupEditor = editor.markupEditor;
    // @ts-expect-error Consumers cannot emit events.
    editor.emit('change', null);
    // @ts-expect-error Toolbar setters are private.
    editor.changeToolbarVisibility({visible: false});
    // @ts-expect-error Exporters are not part of the standalone API.
    const exporters = editor.exporters;
    return {currentMode, isActive, markupEditor, exporters};
}

export function shouldExposePreviewControls(editor: Public.MarkdownMarkupEditorInstance) {
    const visible: boolean = editor.previewVisible;
    const results: void[] = [
        editor.changePreviewVisible(),
        editor.changePreviewVisible(true),
        editor.changePreviewVisible(false),
    ];
    const api = editor;
    // @ts-expect-error Preview visibility is read-only.
    api.previewVisible = false;
    return {visible, results};
}

export function shouldExposeTabFocusControls(editor: Public.MarkdownMarkupEditorInstance) {
    const mode: Public.TabFocusMode = editor.tabFocusMode;
    const result: void = editor.setTabFocusMode('indent');
    const api = editor;
    // @ts-expect-error The current Tab mode is read-only.
    api.tabFocusMode = 'focus';
    // @ts-expect-error Only supported Tab modes are accepted.
    editor.setTabFocusMode('invalid');
    return {mode, result};
}

export function shouldExposeMarkupEvents(editor: Public.MarkdownMarkupEditorInstance) {
    const listener = (payload: null) => payload;
    const onResult: void = editor.on('change', listener);
    const offResult: void = editor.off('change', listener);
    editor.on('submit', listener);
    editor.on('cancel', listener);
    editor.on('change-tab-focus-mode', listener);
    editor.off('change-tab-focus-mode', listener);
    editor.on('change-toolbar-visibility', ({visible}): boolean => visible);
    editor.on('toolbar-action', ({editorMode, id, attrs: _attrs}) => {
        const mode: 'markup' = editorMode;
        const action: string = id;
        const custom: typeof _attrs = {custom: {value: 1}};
        return {mode, action, custom};
    });
    // @ts-expect-error Change events carry null.
    editor.on('change', (_value: string) => {});
    // @ts-expect-error There are no mode switch events.
    editor.on('change-editor-mode', listener);
    editor.on('change-split-mode-enabled', ({splitModeEnabled}): boolean => splitModeEnabled);
    editor.on('change-preview-visible', ({visible}): boolean => visible);
    return {onResult, offResult};
}

export function shouldExposeDirectContext(
    editor: Public.MarkdownMarkupEditorInstance,
    api: typeof Public,
) {
    const hook: () => Public.MarkdownMarkupEditorInstance | null =
        api.useMarkdownMarkupEditorContext;
    const props: ComponentProps<typeof Public.MarkdownMarkupEditorProvider> = {value: editor};
    props.value = null;
    const context = hook();
    // @ts-expect-error The context is the API, not a wrapper.
    const wrappedEditor = context?.editor;
    // @ts-expect-error The context does not expose mode identity.
    const mode = context?.mode;
    return {hook, props, wrappedEditor, mode};
}

export function shouldKeepApplicableViewProps(editor: Public.MarkdownMarkupEditorInstance) {
    const ref: Ref<HTMLDivElement> = {current: null};
    const props: ComponentProps<typeof Public.MarkdownMarkupEditorView> = {
        editor,
        stickyToolbar: true,
        ref,
        autofocus: false,
        qa: 'standalone',
        className: 'custom-editor',
        settingsVisible: ['toolbar', 'split', 'tab-focus'],
        enableSubmitInPreview: true,
        hidePreviewAfterSubmit: true,
        toolbarsPreset: {items: {}, orders: {}},
        contenteditableAttributes: {
            'aria-label': 'Description',
            lang: 'en',
        },
    };
    const implicit: Public.MarkdownMarkupEditorViewProps = {stickyToolbar: false};
    // @ts-expect-error stickyToolbar is required.
    const missingSticky: Public.MarkdownMarkupEditorViewProps = {editor};
    const invalidRef: ComponentProps<typeof Public.MarkdownMarkupEditorView> = {
        stickyToolbar: false,
        // @ts-expect-error The forwarded ref refers to a div.
        ref: {current: document.createElement('button')},
    };
    return {props, implicit, missingSticky, invalidRef};
}

export function shouldRejectForeignViewProps(viewProps: Public.MarkdownMarkupEditorViewProps) {
    const props = viewProps;
    // @ts-expect-error Mode selection is absent.
    props.settingsVisible = ['mode'];
    // @ts-expect-error Use toolbarsPreset for customization.
    props.wysiwygToolbarConfig = [];
    // @ts-expect-error Use toolbarsPreset for customization.
    props.markupToolbarConfig = [];
    // @ts-expect-error Use toolbarsPreset for customization.
    props.wysiwygHiddenActionsConfig = [];
    // @ts-expect-error Use toolbarsPreset for customization.
    props.markupHiddenActionsConfig = [];
    // @ts-expect-error Standalone attributes do not accept a pair of modes.
    props.contenteditableAttributes = {wysiwyg: {}, markup: {}};
    // @ts-expect-error CodeMirror owns the role of its content element.
    props.contenteditableAttributes = {role: 'textbox'};
    // @ts-expect-error Content editability is controlled by the editor.
    props.contenteditableAttributes = {contenteditable: 'false'};
}

export function shouldKeepStructuralInstanceTypes(editor: Public.MarkdownEditorInstance) {
    const props: Public.MarkdownMarkupEditorViewProps = {editor, stickyToolbar: false};
    return props;
}
