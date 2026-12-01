import {describe, expect, it, vi} from 'vitest';

import {type TabFocusMode, TabFocusModeState} from './tab-focus-mode';

describe('TabFocusModeState', () => {
    it('should initialize independent modes for each editor', () => {
        const first = new TabFocusModeState();
        const second = new TabFocusModeState('focus');

        first.toggle();

        expect(first.getMode()).toBe('focus');
        expect(second.getMode()).toBe('focus');

        second.toggle();

        expect(first.getMode()).toBe('focus');
        expect(second.getMode()).toBe('indent');
    });

    it('should notify subscribers only after the mode changes', () => {
        const state = new TabFocusModeState();
        const listener = vi.fn(() => state.getMode());
        state.on('change', listener);

        state.setMode('indent');
        expect(listener).not.toHaveBeenCalled();

        state.setMode('focus');
        state.setMode('focus');
        state.toggle();

        expect(listener.mock.calls).toEqual([[{mode: 'focus'}], [{mode: 'indent'}]]);
        expect(listener.mock.results.map(({value}) => value)).toEqual(['focus', 'indent']);
    });

    it('should notify the owner after all internal subscribers', () => {
        const calls: string[] = [];
        const afterSync = vi.fn();
        const state = new TabFocusModeState('indent', afterSync);
        afterSync.mockImplementation(() => calls.push(`owner:${state.getMode()}`));
        state.on('change', () => calls.push(`first:${state.getMode()}`));
        state.on('change', () => calls.push(`second:${state.getMode()}`));

        state.setMode('focus');

        expect(calls).toEqual(['first:focus', 'second:focus', 'owner:focus']);
        expect(afterSync).toHaveBeenCalledExactlyOnceWith();
    });

    it.each([
        {initialMode: 'indent', nextMode: 'focus'},
        {initialMode: 'focus', nextMode: 'indent'},
    ] as const)(
        'should discard an obsolete notification after a nested $initialMode to $nextMode change',
        ({initialMode, nextMode}) => {
            const notifications: TabFocusMode[] = [];
            const afterSync = vi.fn();
            const state = new TabFocusModeState(initialMode, afterSync);
            afterSync.mockImplementation(() => notifications.push(state.getMode()));
            state.on('change', () => {
                if (state.getMode() === nextMode) state.setMode(initialMode);
            });

            state.setMode(nextMode);

            expect(state.getMode()).toBe(initialMode);
            expect(notifications).toEqual([initialMode]);
            expect(afterSync).toHaveBeenCalledExactlyOnceWith();
        },
    );

    it('should stop notifying a removed subscriber', () => {
        const state = new TabFocusModeState();
        const listener = vi.fn();
        state.on('change', listener);
        state.off('change', listener);

        state.toggle();

        expect(listener).not.toHaveBeenCalled();
        expect(state.getMode()).toBe('focus');
    });
});
