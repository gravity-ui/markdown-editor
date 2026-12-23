import type {EditorView} from '@codemirror/view';
import {describe, expect, it, onTestFinished, vi} from 'vitest';

import {MarkupCore} from 'src/bundle/markup/MarkupCore';
import type {EditorEventMap} from 'src/bundle/shared/events';
import {Logger} from 'src/common/logger';
import {ReactRenderStorage} from 'src/common/react-renderer';
import {DirectiveSyntaxContext} from 'src/common/utils/directive';
import {EventEmitter} from 'src/common/utils/event-emitter';
import {TabFocusModeState} from 'src/common/utils/tab-focus-mode';

vi.hoisted(() => {
    // Set the platform before CodeMirror reads it.
    Object.defineProperty(window.navigator, 'platform', {value: 'MacIntel', configurable: true});
});

function createView(doc: string, tabFocusState?: TabFocusModeState): EditorView {
    const core = new MarkupCore(
        {
            preset: 'zero',
            logger: new Logger(),
            renderStorage: new ReactRenderStorage(),
            directiveSyntax: new DirectiveSyntaxContext(undefined),
            tabFocusMode: tabFocusState,
            markupConfig: {searchPanel: false},
        },
        new EventEmitter<EditorEventMap>(),
        () => doc,
    );
    onTestFinished(() => core.destroy());
    return core.getEditor().cm;
}

describe('markup editor keymap on macOS', () => {
    it('should leave Opt+Shift+A to the browser: it types "Å" on macOS layouts', () => {
        const view = createView('text');
        view.focus();

        // macOS reports the composed character in event.key, so CodeMirror resolves Alt
        // combinations by key code instead. That turns this event into the "Alt-A" binding of
        // defaultKeymap (toggleBlockComment) and inserts an HTML comment over the character.
        const event = new KeyboardEvent('keydown', {
            key: 'Å',
            code: 'KeyA',
            keyCode: 65,
            altKey: true,
            shiftKey: true,
            bubbles: true,
            cancelable: true,
        });

        view.contentDOM.dispatchEvent(event);

        expect(view.state.sliceDoc()).toBe('text');
        expect(event.defaultPrevented).toBe(false);
    });

    it('should leave Opt+Shift+0 to the browser: it types "`" on the Russian layout', () => {
        const view = createView('text');
        view.focus();

        // Alt combinations resolve by the produced character, so this event reaches the
        // "Alt-`" binding of completionKeymap (startCompletion) and the backtick is lost.
        const event = new KeyboardEvent('keydown', {
            key: '`',
            code: 'Digit0',
            keyCode: 48,
            altKey: true,
            shiftKey: true,
            bubbles: true,
            cancelable: true,
        });

        view.contentDOM.dispatchEvent(event);

        expect(event.defaultPrevented).toBe(false);
    });

    it.each([
        {key: 'Â', code: 'KeyM', keyCode: 77, togglesTabFocus: true},
        {key: 'Â', code: 'Semicolon', keyCode: 77, togglesTabFocus: true},
        {key: 'M', code: 'KeyM', keyCode: 77, togglesTabFocus: true},
        {key: '…', code: 'KeyM', keyCode: 188, togglesTabFocus: false},
    ])(
        'should only intercept a logical M with Opt+Shift ($key at $code)',
        ({key, code, keyCode, togglesTabFocus}) => {
            const view = createView('text');
            view.focus();
            const event = new KeyboardEvent('keydown', {
                key,
                code,
                keyCode,
                altKey: true,
                shiftKey: true,
                bubbles: true,
                cancelable: true,
            });

            view.contentDOM.dispatchEvent(event);

            expect(event.defaultPrevented).toBe(togglesTabFocus);
            const tab = new KeyboardEvent('keydown', {
                key: 'Tab',
                code: 'Tab',
                keyCode: 9,
                bubbles: true,
                cancelable: true,
            });
            view.contentDOM.dispatchEvent(tab);

            expect(tab.defaultPrevented).toBe(!togglesTabFocus);
            expect(view.state.sliceDoc()).toBe(togglesTabFocus ? 'text' : '\ttext');
        },
    );

    it.each([
        {key: 'Â', mode: 'indent'},
        {key: 'M', mode: 'indent'},
        {key: 'Â', mode: 'focus'},
        {key: 'M', mode: 'focus'},
    ] as const)(
        'should leave Opt+Shift+M with key $key to the browser in $mode mode',
        ({key, mode}) => {
            const state = new TabFocusModeState(mode);
            const change = vi.fn();
            state.on('change', change);
            const view = createView('text', state);
            view.focus();
            const event = new KeyboardEvent('keydown', {
                key,
                code: 'KeyM',
                keyCode: 77,
                altKey: true,
                shiftKey: true,
                bubbles: true,
                cancelable: true,
            });

            view.contentDOM.dispatchEvent(event);

            expect(event.defaultPrevented).toBe(false);
            expect(state.getMode()).toBe(mode);
            expect(change).not.toHaveBeenCalled();
            expect(view.state.sliceDoc()).toBe('text');

            const tab = new KeyboardEvent('keydown', {
                key: 'Tab',
                code: 'Tab',
                keyCode: 9,
                bubbles: true,
                cancelable: true,
            });
            view.contentDOM.dispatchEvent(tab);

            expect(tab.defaultPrevented).toBe(mode === 'indent');
            expect(view.state.sliceDoc()).toBe(mode === 'indent' ? '\ttext' : 'text');
        },
    );

    it('should keep Ctrl+Space bound to completion', () => {
        const view = createView('text');
        view.focus();

        const event = new KeyboardEvent('keydown', {
            key: ' ',
            code: 'Space',
            keyCode: 32,
            ctrlKey: true,
            bubbles: true,
            cancelable: true,
        });

        view.contentDOM.dispatchEvent(event);

        expect(event.defaultPrevented).toBe(true);
    });
});
