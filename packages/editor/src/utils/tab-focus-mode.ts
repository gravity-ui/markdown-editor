import {EventEmitter} from './event-emitter';

export type TabFocusMode = 'focus' | 'indent';

type TabFocusModeEventMap = {
    change: {mode: TabFocusMode};
};

export class TabFocusModeState extends EventEmitter<TabFocusModeEventMap> {
    #mode: TabFocusMode;
    #revision = 0;
    readonly #onChange?: () => void;

    constructor(initialMode: TabFocusMode = 'indent', onChange?: () => void) {
        super();
        this.#mode = initialMode;
        this.#onChange = onChange;
    }

    getMode(): TabFocusMode {
        return this.#mode;
    }

    setMode(mode: TabFocusMode): void {
        if (this.#mode === mode) return;
        this.#mode = mode;
        const revision = ++this.#revision;
        this.emit('change', {mode});
        if (revision === this.#revision) this.#onChange?.();
    }

    toggle(): void {
        this.setMode(this.#mode === 'focus' ? 'indent' : 'focus');
    }
}
