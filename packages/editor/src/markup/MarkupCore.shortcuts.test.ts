import type {EditorView} from '@codemirror/view';
import {describe, expect, it, onTestFinished, vi} from 'vitest';

import type {EditorEventMap} from 'src/common/editor/events';
import {Logger} from 'src/common/logger';
import {ReactRenderStorage} from 'src/common/react-renderer';
import {DirectiveSyntaxContext} from 'src/common/utils/directive';
import {EventEmitter} from 'src/common/utils/event-emitter';
import {TabFocusModeState} from 'src/common/utils/tab-focus-mode';

import {MarkupCore} from './MarkupCore';

vi.hoisted(() => {
    Object.defineProperty(window.navigator, 'platform', {value: 'Win32', configurable: true});
});

describe('MarkupCore: Tab focus shortcut priority', () => {
    it('should handle Ctrl+M before the native shortcut', () => {
        const state = new TabFocusModeState();
        const change = vi.fn();
        state.on('change', change);
        const core = new MarkupCore(
            {
                preset: 'zero',
                logger: new Logger(),
                renderStorage: new ReactRenderStorage(),
                directiveSyntax: new DirectiveSyntaxContext(undefined),
                tabFocusMode: state,
                markupConfig: {searchPanel: false},
            },
            new EventEmitter<EditorEventMap>(),
            () => 'text',
        );
        onTestFinished(() => core.destroy());
        const view = core.getEditor().cm;
        document.body.append(view.dom);
        view.focus();
        const shortcut = {key: 'm', code: 'KeyM', keyCode: 77, ctrlKey: true};
        const tab = {key: 'Tab', code: 'Tab', keyCode: 9};

        expect(pressKey(view, shortcut).defaultPrevented).toBe(true);
        expect(state.getMode()).toBe('focus');
        expect(change).toHaveBeenCalledExactlyOnceWith({mode: 'focus'});
        expect(pressKey(view, tab).defaultPrevented).toBe(false);
        expect(view.state.sliceDoc()).toBe('text');

        expect(pressKey(view, shortcut).defaultPrevented).toBe(true);
        expect(state.getMode()).toBe('indent');
        expect(change.mock.calls).toEqual([[{mode: 'focus'}], [{mode: 'indent'}]]);
        expect(pressKey(view, tab).defaultPrevented).toBe(true);
        expect(view.state.sliceDoc()).toBe('\ttext');
    });
});

function pressKey(view: EditorView, init: KeyboardEventInit) {
    const event = new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        ...init,
    });
    view.contentDOM.dispatchEvent(event);
    return event;
}
