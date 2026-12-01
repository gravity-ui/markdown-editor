import type {CommonEditor, MarkupString} from 'src/common';
import type {Listener, SafeEventEmitter} from 'src/utils/event-emitter';
import type {TabFocusMode, TabFocusModeState} from 'src/utils/tab-focus-mode';

import type {MarkdownEditorOptions} from '../types';

import type {EditorHost} from './editor-host';
import type {EditorEventMap} from './events';
import type {ModeCore, ModeCoreOptions} from './types';

/** @internal */
export abstract class StandaloneEditorBinding<T extends CommonEditor> implements EditorHost {
    readonly logger: ModeCoreOptions['logger'];
    readonly preset: ModeCoreOptions['preset'];
    readonly mobile: boolean;
    readonly renderStorage: ModeCoreOptions['renderStorage'];
    protected readonly core: ModeCore<T>;
    readonly #events: SafeEventEmitter<EditorEventMap>;
    readonly #tabFocusMode?: TabFocusModeState;
    #toolbarVisible: boolean;
    #view?: object;

    protected readonly documentMethods = {
        focus: () => this.focus(),
        hasFocus: () => this.core.getEditor().hasFocus(),
        getValue: () => this.core.getEditor().getValue(),
        isEmpty: () => this.core.getEditor().isEmpty(),
        clear: () => this.core.getEditor().clear(),
        replace: (value: MarkupString) => this.core.getEditor().replace(value),
        prepend: (value: MarkupString) => this.core.getEditor().prepend(value),
        append: (value: MarkupString) => this.core.getEditor().append(value),
        insert: (value: MarkupString) => this.core.getEditor().insert(value),
        moveCursor: (position: 'start' | 'end' | {line: number}) => {
            if (typeof position === 'object') this.core.moveCursorToLine(position.line);
            else this.core.getEditor().moveCursor(position);
        },
    };

    constructor(
        options: ModeCoreOptions & Pick<MarkdownEditorOptions, 'mobile' | 'initial'>,
        events: SafeEventEmitter<EditorEventMap>,
        core: ModeCore<T>,
    ) {
        this.logger = options.logger;
        this.preset = options.preset;
        this.mobile = options.mobile ?? false;
        this.renderStorage = options.renderStorage;
        this.core = core;
        this.#events = events;
        this.#tabFocusMode = options.tabFocusMode;
        this.#toolbarVisible = options.initial?.toolbarVisible ?? true;
    }

    get toolbarVisible() {
        return this.#toolbarVisible;
    }

    get tabFocusMode(): TabFocusMode {
        return this.#tabFocusMode?.getMode() ?? 'indent';
    }

    get tabFocusModeEnabled(): boolean {
        return this.#tabFocusMode !== undefined;
    }

    readonly setTabFocusMode = (mode: TabFocusMode): void => {
        this.#tabFocusMode?.setMode(mode);
    };

    focus(): void {
        this.core.getEditor().focus();
    }

    on<K extends keyof EditorEventMap>(type: K, listener: Listener<EditorEventMap[K]>): void {
        this.#events.on(type, listener);
    }

    off<K extends keyof EditorEventMap>(type: K, listener: Listener<EditorEventMap[K]>): void {
        this.#events.off(type, listener);
    }

    emit<K extends keyof EditorEventMap>(type: K, value: EditorEventMap[K]): void {
        this.#events.emit(type, value);
    }

    changeToolbarVisibility(options: {visible: boolean}): void {
        this.#toolbarVisible = options.visible;
        this.emit('rerender', null);
        this.emit('change-toolbar-visibility', options);
    }

    attachView(): () => void {
        if (this.#view) throw new Error('Only one View can be mounted per editor');
        const token = {};
        this.#view = token;
        try {
            this.core.getEditor();
        } catch (error) {
            this.#view = undefined;
            throw error;
        }
        return () => {
            if (this.#view === token) this.#view = undefined;
        };
    }

    destroy(): void {
        this.core.destroy();
    }
}
