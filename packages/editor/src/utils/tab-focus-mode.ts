import {EventEmitter} from './event-emitter';

export type TabFocusMode = 'focus' | 'indent';

type TabFocusModeEventMap = {
    change: {mode: TabFocusMode};
};

export class TabFocusModeState extends EventEmitter<TabFocusModeEventMap> {
    #mode: TabFocusMode;
    #revision = 0;
    readonly #afterSync?: () => void;

    constructor(initialMode: TabFocusMode = 'indent', afterSync?: () => void) {
        super();
        this.#mode = initialMode;
        this.#afterSync = afterSync;
    }

    getMode(): TabFocusMode {
        return this.#mode;
    }

    setMode(mode: TabFocusMode): void {
        if (this.#mode === mode) return;
        this.#mode = mode;
        const revision = ++this.#revision;
        // Internal listeners synchronize engines before afterSync publishes the public event.
        // Keep the callback separate: a regular listener could run before synchronization.
        this.emit('change', {mode});
        if (revision === this.#revision) this.#afterSync?.();
    }

    toggle(): void {
        this.setMode(this.#mode === 'focus' ? 'indent' : 'focus');
    }
}
