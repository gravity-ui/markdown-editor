import type {ReactNode} from 'react';

import type {EditorView as PMEditorView} from 'prosemirror-view';

import type {CommonEditor, MarkupString} from 'src/common';
import type {EscapeConfig, WysiwygEditor} from 'src/core';
import type {Logger2} from 'src/logger';
import type {Editor as MarkupEditor} from 'src/markup/editor';
import type {ReactRenderStorage, RenderStorage} from 'src/modules/react-renderer';
import type {DirectiveSyntaxContext} from 'src/utils/directive';
import type {Listener} from 'src/utils/event-emitter';
import type {TabFocusMode, TabFocusModeState} from 'src/utils/tab-focus-mode';
import type {FileUploadHandler} from 'src/utils/upload';

import type {DualModeEvents} from './DualModeEvents';
import type {ChangeEditorModeOptions, MarkdownEditorInstance} from './editor-public-types';
import type {EventMap, ToolbarActionData} from './events';
import type {MarkupEditorHost, MarkupPreviewHost} from './markup/editor-host';
import type {MarkdownMarkupEditorInstance} from './markup/public/types';
import type {EditorEventMap as EventMapInt} from './shared/events';
import {createMarkupEditorApi, createWysiwygEditorApi} from './shared/mode-editor-api';
import type {EditorMarkupState, ModeCore, ModeCoreOptions} from './shared/types';
import type {
    MarkdownEditorMode as EditorMode,
    MarkdownEditorPreset as EditorPreset,
    MarkdownEditorMdOptions,
    MarkdownEditorOptions,
    RenderPreview,
    MarkdownEditorSplitMode as SplitMode,
} from './types';
import type {WysiwygEditorHost} from './wysiwyg/editor-host';
import type {MarkdownWysiwygEditorInstance} from './wysiwyg/public/types';

export type {ToolbarActionData, EventMap, ChangeEditorModeOptions};

export type Editor = MarkdownEditorInstance;

type EditorHosts = WysiwygEditorHost & MarkupEditorHost & MarkupPreviewHost;

/** @internal */
export interface EditorInt extends CommonEditor, EditorHosts {
    readonly wysiwygApi: MarkdownWysiwygEditorInstance;
    readonly markupApi: MarkdownMarkupEditorInstance;
    readonly currentMode: EditorMode;
    readonly toolbarVisible: boolean;
    readonly tabFocusMode: TabFocusMode;
    readonly tabFocusModeEnabled: boolean;
    readonly splitModeEnabled: boolean;
    readonly preset: EditorPreset;

    /**
     * Used in demo for dev-tools.
     * @internal
     */
    readonly _wysiwygView?: PMEditorView;

    readonly currentEditor: CommonEditor;
    readonly markupEditor: MarkupEditor;

    readonly disableHTMLParsingInMd?: boolean;

    changeEditorMode(opts: ChangeEditorModeOptions): void;

    setEditorMode(mode: EditorMode, opts?: SetEditorModeOptions): void;

    setTabFocusMode(mode: TabFocusMode): void;

    moveCursor(position: 'start' | 'end' | {line: number}): void;

    changeToolbarVisibility(opts: {visible: boolean}): void;

    changeSplitModeEnabled(opts: {splitModeEnabled: boolean}): void;

    readonly previewVisible: boolean;

    changePreviewVisible(visible?: boolean): void;
}

type SetEditorModeOptions = Pick<ChangeEditorModeOptions, 'emit'>;

/** @internal */
export type EditorOptions = ModeCoreOptions &
    Pick<MarkdownEditorOptions, 'md' | 'initial' | 'markupConfig' | 'wysiwygConfig' | 'mobile'>;

interface EditorRuntime {
    markupState: EditorMarkupState;
    events: DualModeEvents;
    wysiwyg: ModeCore<WysiwygEditor>;
    markup: ModeCore<MarkupEditor>;
}

/** @internal */
export class EditorImpl implements EditorInt {
    readonly #events: DualModeEvents;
    readonly wysiwygApi: MarkdownWysiwygEditorInstance;
    readonly markupApi: MarkdownMarkupEditorInstance;
    readonly #wysiwygCore: ModeCore<WysiwygEditor>;
    readonly #markupCore: ModeCore<MarkupEditor>;
    #destroyed = false;
    #logger: Logger2.ILogger;
    readonly #markupState: EditorMarkupState;
    #editorMode: EditorMode;
    #toolbarVisible: boolean;
    readonly #tabFocusMode?: TabFocusModeState;
    #splitModeEnabled: boolean;
    #splitMode: SplitMode;
    #previewVisible: boolean;
    #renderPreview?: RenderPreview;
    #markupEditorNeedsReplace = false;
    readonly #escapeConfig?: EscapeConfig;
    #mdOptions: Readonly<MarkdownEditorMdOptions>;

    readonly #preset: EditorPreset;
    #renderStorage: ReactRenderStorage;
    #fileUploadHandler?: FileUploadHandler;
    #needToSetDimensionsForUploadedImages: boolean;
    #directiveSyntax: DirectiveSyntaxContext;
    #prepareRawMarkup?: (value: MarkupString) => MarkupString;
    #beforeEditorModeChange?: (
        options: Pick<ChangeEditorModeOptions, 'mode' | 'reason'>,
    ) => boolean | undefined;
    #mobile: boolean;

    get _wysiwygView(): PMEditorView {
        // @ts-expect-error internal typing
        return this.#wysiwygCore.editor?.view;
    }

    get logger(): Logger2.ILogger {
        return this.#logger;
    }

    get currentMode(): EditorMode {
        return this.#editorMode;
    }

    private set currentMode(newMode: EditorMode) {
        switch (newMode) {
            case 'markup': {
                this.#editorMode = newMode;
                if (this.#wysiwygCore.editor) {
                    const markupEditorValue = this.#markupEditorNeedsReplace
                        ? undefined
                        : this.#markupCore.editor?.getValue();
                    const wysiwygEditorValue = this.#wysiwygCore.editor.getValue();
                    if (
                        !markupEditorValue ||
                        this.shouldReplaceMarkupEditorValue(markupEditorValue, wysiwygEditorValue)
                    ) {
                        this.#markupState.markup = wysiwygEditorValue;
                    } else {
                        this.#markupState.markup = markupEditorValue;
                    }
                }
                if (this.#markupCore.editor) {
                    this.#markupEditorNeedsReplace = true;
                    this.#markupCore.editor.replace(this.#markupState.markup);
                    this.#markupEditorNeedsReplace = false;
                }
                break;
            }
            case 'wysiwyg': {
                this.#editorMode = newMode;
                if (this.#markupCore.editor) {
                    const value = this.#markupCore.editor.getValue();
                    this.#markupState.markup = this.#prepareRawMarkup?.(value) ?? value;
                } else if (this.#prepareRawMarkup) {
                    this.#markupState.markup = this.#prepareRawMarkup(this.#markupState.markup);
                }
                this.#wysiwygCore.editor?.replace(this.#markupState.markup);
                break;
            }
            default:
                throw new Error('Unknown editor mode: ' + newMode);
        }
        const ownerDocument =
            this.#markupCore.editor?.cm.dom.ownerDocument ??
            this.#wysiwygCore.editor?.dom.ownerDocument;
        const activeElement = ownerDocument?.activeElement;
        setTimeout(() => {
            if (this.#destroyed) return;
            // Search may open before this timer runs. Do not take focus from its input.
            // Removing the old editor can move focus to body; still focus the new editor then.
            if (
                ownerDocument &&
                ownerDocument.activeElement !== activeElement &&
                ownerDocument.activeElement !== ownerDocument.body
            ) {
                return;
            }
            this.currentEditor.focus();
        }, 30);
    }

    get toolbarVisible(): boolean {
        return this.#toolbarVisible;
    }

    get tabFocusMode(): TabFocusMode {
        return this.#tabFocusMode?.getMode() ?? 'indent';
    }

    get tabFocusModeEnabled(): boolean {
        return this.#tabFocusMode !== undefined;
    }

    get splitModeEnabled(): boolean {
        return this.#splitModeEnabled;
    }

    get splitMode(): SplitMode {
        return this.#splitMode;
    }

    get previewVisible(): boolean {
        return this.#previewVisible;
    }

    get preset(): EditorPreset {
        return this.#preset;
    }

    get mdOptions(): Readonly<MarkdownEditorMdOptions> {
        return this.#mdOptions;
    }

    get directiveSyntax(): DirectiveSyntaxContext {
        return this.#directiveSyntax;
    }

    get renderPreview(): RenderPreview | undefined {
        return this.#renderPreview;
    }

    get currentEditor(): CommonEditor {
        const mode = this.currentMode;
        switch (mode) {
            case 'markup':
                return this.markupEditor;
            case 'wysiwyg':
                return this.wysiwygEditor;
            default:
                throw new Error('Unknown editor mode: ' + mode);
        }
    }

    get wysiwygEditor(): WysiwygEditor {
        return this.#wysiwygCore.getEditor();
    }

    get markupEditor(): MarkupEditor {
        return this.#markupCore.getEditor();
    }

    get renderStorage(): RenderStorage<ReactNode> {
        return this.#renderStorage;
    }

    get fileUploadHandler(): FileUploadHandler | undefined {
        return this.#fileUploadHandler;
    }

    get needToSetDimensionsForUploadedImages(): boolean {
        return this.#needToSetDimensionsForUploadedImages;
    }

    get mobile(): boolean {
        return this.#mobile;
    }

    constructor(opts: EditorOptions, {events, wysiwyg, markup, markupState}: EditorRuntime) {
        const {logger} = opts;

        this.#events = events;
        this.#wysiwygCore = wysiwyg;
        this.#markupCore = markup;

        const {
            md = {},
            initial = {},
            handlers = {},
            experimental = {},
            markupConfig = {},
            mobile = false,
        } = opts;

        this.#logger = logger;
        this.#editorMode = initial.mode ?? 'wysiwyg';
        this.#toolbarVisible = initial.toolbarVisible ?? true;
        this.#tabFocusMode = opts.tabFocusMode;
        this.#splitMode = (markupConfig.renderPreview && markupConfig.splitMode) ?? false;
        this.#splitModeEnabled = (this.#splitMode && initial.splitModeEnabled) ?? false;
        this.#previewVisible = false;
        this.#renderPreview = markupConfig.renderPreview;

        this.#markupState = markupState;

        this.#preset = opts.preset ?? 'full';
        this.#mdOptions = md;

        this.#renderStorage = opts.renderStorage;
        this.#fileUploadHandler = handlers.uploadFile;
        this.#needToSetDimensionsForUploadedImages = Boolean(
            experimental.needToSetDimensionsForUploadedImages,
        );
        this.#directiveSyntax = opts.directiveSyntax;
        this.#prepareRawMarkup = experimental.prepareRawMarkup;
        this.#escapeConfig = opts.wysiwygConfig?.escapeConfig;
        this.#beforeEditorModeChange = experimental.beforeEditorModeChange;
        this.#mobile = mobile;

        this.wysiwygApi = createWysiwygEditorApi(this, wysiwyg, events.wysiwyg.events);
        this.markupApi = createMarkupEditorApi(this, markup, events.markup.events);
    }

    // ---> implements CodeEditor

    get cm() {
        return this.markupEditor.cm;
    }

    // <--- implements CodeEditor

    // ---> implements ActionStorage
    get actions(): WysiwygEditor.Actions {
        return this.wysiwygEditor.actions;
    }

    action<T extends keyof WysiwygEditor.Actions>(actionName: T): WysiwygEditor.Actions[T] {
        return this.wysiwygEditor.action(actionName);
    }

    // <--- implements ActionStorage

    on<K extends keyof EventMapInt>(type: K, listener: Listener<EventMapInt[K]>): void {
        this.#events.on(type, listener);
    }

    off<K extends keyof EventMapInt>(type: K, listener: Listener<EventMapInt[K]>): void {
        this.#events.off(type, listener);
    }

    emit<K extends keyof EventMapInt>(type: K, value: EventMapInt[K]): void {
        this.#events.emit(type, value);
    }

    countOf<K extends keyof EventMapInt>(type: K): number {
        return this.#events.countOf(type);
    }

    destroy() {
        this.#destroyed = true;
        this.#wysiwygCore.destroy();
        this.#markupCore.destroy();
    }

    setEditorMode(mode: EditorMode, opts?: SetEditorModeOptions): void {
        this.changeEditorMode({mode, reason: 'manually', emit: opts?.emit});
    }

    setTabFocusMode(mode: TabFocusMode): void {
        this.#tabFocusMode?.setMode(mode);
    }

    changeEditorMode({emit = true, ...opts}: ChangeEditorModeOptions): void {
        if (this.#editorMode === opts.mode) return;

        if (this.#beforeEditorModeChange?.({mode: opts.mode, reason: opts.reason}) === false) {
            return;
        }

        this.logger.event({
            event: 'mode-change',
            prevMode: this.#editorMode,
            nextMode: opts.mode,
            reason: opts.reason,
        });

        const previousMode = this.#editorMode;
        const previousMarkup = this.#markupState.markup;
        try {
            this.currentMode = opts.mode;
        } catch (error) {
            this.#editorMode = previousMode;
            this.#markupState.markup = previousMarkup;
            throw error;
        }

        this.emit('rerender', null);

        if (emit) {
            this.emit('change-editor-mode', opts);
        }
    }

    changeToolbarVisibility(opts: {visible: boolean}): void {
        this.#toolbarVisible = opts.visible;
        this.#events.emitAfterRerender(['change-toolbar-visibility', opts]);
    }

    changeSplitModeEnabled(opts: {splitModeEnabled: boolean}): void {
        if (this.#splitModeEnabled === opts.splitModeEnabled) return;
        this.#splitModeEnabled = opts.splitModeEnabled;
        if (opts.splitModeEnabled && this.#previewVisible) {
            this.#previewVisible = false;
            this.#events.emitAfterRerender(
                ['change-preview-visible', {visible: false}],
                ['change-split-mode-enabled', opts],
            );
        } else {
            this.#events.emitAfterRerender(['change-split-mode-enabled', opts]);
        }
    }

    changePreviewVisible(visible = !this.#previewVisible): void {
        if (!this.#renderPreview || this.#splitModeEnabled) return;
        if (this.#previewVisible === visible) return;
        this.#previewVisible = visible;
        this.#events.emitAfterRerender(['change-preview-visible', {visible}]);
    }

    focus(): void {
        return this.currentEditor.focus();
    }

    hasFocus(): boolean {
        return this.currentEditor.hasFocus();
    }

    getValue: () => MarkupString = () => this.currentEditor.getValue();

    isEmpty(): boolean {
        return this.currentEditor.isEmpty();
    }

    clear(): void {
        return this.currentEditor.clear();
    }

    replace(newMarkup: MarkupString): void {
        return this.currentEditor.replace(newMarkup);
    }

    prepend(markup: MarkupString): void {
        return this.currentEditor.prepend(markup);
    }

    append(markup: MarkupString): void {
        return this.currentEditor.append(markup);
    }

    insert(markup: MarkupString): void {
        return this.currentEditor.insert(markup);
    }

    moveCursor(
        position:
            | 'start'
            | 'end'
            | {
                  /** 0-based line number */
                  line: number;
              },
    ): void {
        if (typeof position === 'object') {
            return this.moveCursorToLine(position.line);
        }

        return this.currentEditor.moveCursor(position);
    }

    private moveCursorToLine(/** 0-based line number */ line: number): void {
        const mode = this.currentMode;

        switch (mode) {
            case 'markup': {
                this.#markupCore.moveCursorToLine(line);
                break;
            }
            case 'wysiwyg': {
                this.#wysiwygCore.moveCursorToLine(line);
                break;
            }
            default:
                throw new Error('Unknown editor mode: ' + mode);
        }
    }

    private shouldReplaceMarkupEditorValue(markupValue: string, wysiwygValue: string): boolean {
        const editor = this.#wysiwygCore.editor;
        const serializedEditorMarkup = editor?.serializer.serialize(
            editor.parser.parse(markupValue),
            this.#escapeConfig,
        );
        return serializedEditorMarkup?.trim() !== wysiwygValue.trim();
    }
}
