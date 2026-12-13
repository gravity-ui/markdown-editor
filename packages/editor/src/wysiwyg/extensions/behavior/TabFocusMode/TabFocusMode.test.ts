import {Plugin} from 'prosemirror-state';
import {afterEach, describe, expect, it, vi} from 'vitest';

import {isMac} from 'src/common/utils/platform';
import {TabFocusModeState} from 'src/common/utils/tab-focus-mode';

import {WysiwygEditor} from '../../../core/Editor';
import {BaseSchemaSpecs} from '../../base/BaseSchema/BaseSchemaSpecs';

import {TabFocusMode} from './TabFocusMode';

vi.hoisted(() => {
    Object.defineProperty(window.navigator, 'platform', {value: 'MacIntel', configurable: true});
});

describe('WYSIWYG Tab focus mode', () => {
    const editors: WysiwygEditor[] = [];

    afterEach(() => {
        for (const editor of editors) editor.destroy();
        editors.length = 0;
    });

    function createEditor(
        state: TabFocusModeState,
        attributes: () => Record<string, string> = () => ({}),
    ) {
        const command = vi.fn(() => true);
        const domHandler = vi.fn(() => false);
        const editor = new WysiwygEditor({
            initialContent: 'Text',
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(TabFocusMode, {state, attributes})
                    .addPlugin(() => new Plugin({props: {handleDOMEvents: {keydown: domHandler}}}))
                    .addKeymap(() => ({Tab: command, 'Shift-Tab': command})),
        });
        editors.push(editor);
        return {editor, command, domHandler};
    }

    function dispatchKey(editor: WysiwygEditor, init: KeyboardEventInit) {
        const event = new KeyboardEvent('keydown', {bubbles: true, cancelable: true, ...init});
        editor.dom.dispatchEvent(event);
        return event;
    }

    it('should let input attributes override provided defaults independently', () => {
        const shortcut = 'Control+Shift+M';
        const {editor} = createEditor(new TabFocusModeState(), () => ({
            'aria-description': 'Tab navigation',
            'aria-keyshortcuts': shortcut,
        }));

        expect(editor.dom.getAttribute('aria-description')).toBe('Tab navigation');
        expect(editor.dom.getAttribute('aria-keyshortcuts')).toBe(shortcut);

        editor.setInputAttributes({'aria-description': 'Custom description'});

        expect(editor.dom.getAttribute('aria-description')).toBe('Custom description');
        expect(editor.dom.getAttribute('aria-keyshortcuts')).toBe(shortcut);
    });

    it.each([false, true])(
        'should bypass editor commands only in focus mode with Shift %s',
        (shiftKey) => {
            const state = new TabFocusModeState();
            const {editor, command, domHandler} = createEditor(state);

            expect(dispatchKey(editor, {key: 'Tab', shiftKey}).defaultPrevented).toBe(true);
            expect(command).toHaveBeenCalledTimes(1);
            expect(domHandler).toHaveBeenCalledTimes(1);

            state.setMode('focus');

            expect(dispatchKey(editor, {key: 'Tab', shiftKey}).defaultPrevented).toBe(false);
            expect(command).toHaveBeenCalledTimes(1);
            expect(domHandler).toHaveBeenCalledTimes(1);

            state.setMode('indent');

            expect(dispatchKey(editor, {key: 'Tab', shiftKey}).defaultPrevented).toBe(true);
            expect(command).toHaveBeenCalledTimes(2);
            expect(domHandler).toHaveBeenCalledTimes(2);
        },
    );

    it('should toggle the standalone mode with the keyboard shortcut', () => {
        const state = new TabFocusModeState();
        const {editor} = createEditor(state);

        const first = dispatchKey(editor, {
            key: 'm',
            code: 'KeyM',
            keyCode: 77,
            ctrlKey: true,
            shiftKey: isMac(),
        });

        expect(first.defaultPrevented).toBe(true);
        expect(state.getMode()).toBe('focus');

        dispatchKey(editor, {
            key: 'm',
            code: 'KeyM',
            keyCode: 77,
            ctrlKey: true,
            shiftKey: isMac(),
        });

        expect(state.getMode()).toBe('indent');
    });

    it.each(['m', 'ь'])(
        'should recognize the native shortcut with the %s layout and follow native repeat behavior',
        (key) => {
            const state = new TabFocusModeState();
            const change = vi.fn();
            state.on('change', change);
            const {editor} = createEditor(state);
            const shortcut = {
                key,
                code: 'KeyM',
                keyCode: 77,
                ctrlKey: true,
                shiftKey: isMac(),
            };

            expect(dispatchKey(editor, {...shortcut, metaKey: true}).defaultPrevented).toBe(false);
            expect(change).not.toHaveBeenCalled();

            expect(dispatchKey(editor, shortcut).defaultPrevented).toBe(true);
            expect(dispatchKey(editor, {...shortcut, repeat: true}).defaultPrevented).toBe(true);
            expect(state.getMode()).toBe('indent');
            expect(change.mock.calls).toEqual([[{mode: 'focus'}], [{mode: 'indent'}]]);
        },
    );

    it('should leave shortcut handling to ProseMirror during composition', () => {
        const state = new TabFocusModeState();
        const {editor} = createEditor(state);
        editor.dom.dispatchEvent(new CompositionEvent('compositionstart', {bubbles: true}));

        const event = dispatchKey(editor, {
            isComposing: true,
            key: 'm',
            code: 'KeyM',
            keyCode: 77,
            ctrlKey: true,
            shiftKey: isMac(),
        });

        editor.dom.dispatchEvent(new CompositionEvent('compositionend', {bubbles: true}));

        expect(state.getMode()).toBe('indent');
        expect(event.defaultPrevented).toBe(false);
    });

    it.each([
        {name: 'Tab', init: {}},
        {name: 'Shift+Tab', init: {shiftKey: true}},
        {name: 'Option+Tab', init: {altKey: true}},
        {name: 'Control+Tab', init: {ctrlKey: true}},
        {name: 'Meta+Tab', init: {metaKey: true}},
        {name: 'Tab during composition', init: {isComposing: true}},
    ])(
        'should let $name bypass ProseMirror handlers and reach the parent in focus mode',
        ({init}) => {
            const state = new TabFocusModeState('focus');
            const {editor, command, domHandler} = createEditor(state);
            const parent = document.createElement('div');
            const handler = vi.fn();
            parent.addEventListener('keydown', handler);
            parent.append(editor.dom);

            const event = dispatchKey(editor, {key: 'Tab', ...init});

            expect(handler).toHaveBeenCalledExactlyOnceWith(event);
            expect(command).not.toHaveBeenCalled();
            expect(domHandler).not.toHaveBeenCalled();
            expect(event.defaultPrevented).toBe(false);
        },
    );

    it('should preserve nested widget handlers in focus mode', () => {
        const state = new TabFocusModeState('focus');
        const {editor, command} = createEditor(state);
        const widget = document.createElement('button');
        const handler = vi.fn((event: KeyboardEvent) => event.preventDefault());
        widget.addEventListener('keydown', handler);
        editor.dom.append(widget);
        const event = new KeyboardEvent('keydown', {
            key: 'Tab',
            bubbles: true,
            cancelable: true,
        });

        widget.dispatchEvent(event);

        expect(handler).toHaveBeenCalledOnce();
        expect(command).not.toHaveBeenCalled();
        expect(event.defaultPrevented).toBe(true);
    });
});
