import type {Logger2} from 'src/logger';

import {type EditorEventMap, EditorEvents, type ModeEvents} from './shared/events';

type EventListeners = {[K in keyof EditorEventMap]?: (value: EditorEventMap[K]) => void};
type EditorEvent = {[K in keyof EditorEventMap]: [K, EditorEventMap[K]]}[keyof EditorEventMap];

/** @internal */
export class DualModeEvents extends EditorEvents {
    readonly wysiwyg;
    readonly markup;
    readonly #pending: (() => void)[] = [];

    readonly #uiEvents: EventListeners = {
        // The View submits from the fullscreen markup preview.
        submit: () => this.markup.events.emit('submit', null),
        'toolbar-action': (action) => this[action.editorMode].events.emit('toolbar-action', action),
        'change-toolbar-visibility': (state) => {
            this.wysiwyg.events.emit('change-toolbar-visibility', {...state});
            this.markup.events.emit('change-toolbar-visibility', state);
        },
        'change-preview-visible': (state) =>
            this.markup.events.emit('change-preview-visible', state),
        'change-split-mode-enabled': (state) =>
            this.markup.events.emit('change-split-mode-enabled', state),
    };

    constructor(logger: Logger2.ILogger) {
        super(logger);
        this.wysiwyg = this.#createModeChannel(logger);
        this.markup = this.#createModeChannel(logger);
    }

    override emit<K extends keyof EditorEventMap>(type: K, value: EditorEventMap[K]): void {
        if (this.#uiEvents[type]) {
            this.#dispatch([[type, value]]);
            return;
        }
        super.emit(type, value);
        if (type === 'change-tab-focus-mode') {
            // Listeners read the current mode from the editor.
            this.wysiwyg.events.emit('change-tab-focus-mode', null);
            this.markup.events.emit('change-tab-focus-mode', null);
        }
    }

    emitAfterRerender(...changes: EditorEvent[]): void {
        this.#dispatch([['rerender', null], ...changes]);
    }

    #dispatch<K extends keyof EditorEventMap>(changes: [K, EditorEventMap[K]][]): void {
        const outermost = this.#pending.length === 0;
        try {
            // A render or an owner listener can change UI state again.
            for (const [type, value] of changes) {
                const notify = this.#uiEvents[type];
                if (notify) {
                    const modeValue = value && {...value};
                    this.#pending.push(() => notify(modeValue));
                }
            }
            for (const [type, value] of changes) super.emit(type, value);
            if (outermost) {
                for (const deliver of this.#pending) deliver();
            }
        } finally {
            if (outermost) this.#pending.length = 0;
        }
    }

    #createModeChannel(logger: Logger2.ILogger) {
        const events = new EditorEvents(logger);
        const core: ModeEvents = {
            on: (type, listener) => this.on(type, listener),
            off: (type, listener) => this.off(type, listener),
            emit: (type, value) => {
                super.emit(type, value);
                if (type === 'change' || type === 'cancel' || type === 'submit') {
                    events.emit(type, value);
                }
            },
        };
        return {core, events};
    }
}
