import {EditorView} from '@codemirror/view';
import {afterEach, describe, expect, it, vi} from 'vitest';

import {i18n} from 'src/i18n/bundle';
import {Action, formatter} from 'src/shortcuts';

import {TabFocusModeState} from '../../utils/tab-focus-mode';

import {createMarkupTabFocusMode} from './tab-focus-mode';

vi.hoisted(() => {
    Object.defineProperty(window.navigator, 'platform', {value: 'MacIntel', configurable: true});
});

describe('markup Tab focus mode', () => {
    const views = new Set<EditorView>();

    afterEach(() => {
        for (const view of views) view.destroy();
        views.clear();
        vi.restoreAllMocks();
    });

    function createView(state: TabFocusModeState) {
        const tabFocus = createMarkupTabFocusMode(state);
        const view = new EditorView({
            parent: document.body,
            extensions: [tabFocus.extension],
        });
        views.add(view);
        view.focus();
        return view;
    }

    function pressKey(view: EditorView, init: KeyboardEventInit) {
        const event = new KeyboardEvent('keydown', {
            bubbles: true,
            cancelable: true,
            ...init,
        });
        view.contentDOM.dispatchEvent(event);
        return event;
    }

    it('should register localized attributes with the Tab shortcut', () => {
        const view = createView(new TabFocusModeState());
        const shortcut = formatter.toAriaKey(Action.ToggleTabFocusMode);

        expect(view.contentDOM.getAttribute('aria-description')).toBe(
            i18n('tab-focus-mode_hint', {shortcut: shortcut ?? ''}),
        );
        expect(view.contentDOM.getAttribute('aria-keyshortcuts')).toBe(shortcut);
    });

    it('should toggle the shared mode once with the configured shortcut', () => {
        const state = new TabFocusModeState();
        const change = vi.fn();
        state.on('change', change);
        const view = createView(state);

        const event = pressKey(view, {
            key: 'M',
            code: 'KeyM',
            keyCode: 77,
            ctrlKey: true,
            shiftKey: true,
        });

        expect(event.defaultPrevented).toBe(true);
        expect(state.getMode()).toBe('focus');
        expect(change).toHaveBeenCalledExactlyOnceWith({mode: 'focus'});
    });

    it.each(['M', 'Ь'])(
        'should run the native shortcut command with the %s layout on every keydown',
        (key) => {
            const state = new TabFocusModeState();
            const change = vi.fn();
            state.on('change', change);
            const view = createView(state);
            const shortcut = {
                key,
                code: 'KeyM',
                keyCode: 77,
                ctrlKey: true,
                shiftKey: true,
            };

            expect(pressKey(view, {...shortcut, altKey: true}).defaultPrevented).toBe(false);
            expect(change).not.toHaveBeenCalled();

            expect(pressKey(view, shortcut).defaultPrevented).toBe(true);
            expect(pressKey(view, {...shortcut, repeat: true}).defaultPrevented).toBe(true);
            expect(state.getMode()).toBe('indent');
            expect(change.mock.calls).toEqual([[{mode: 'focus'}], [{mode: 'indent'}]]);
        },
    );
});
