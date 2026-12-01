import {EditorView, ViewPlugin} from '@codemirror/view';
import {afterEach, describe, expect, it, onTestFinished, vi} from 'vitest';

import {i18n} from 'src/i18n/bundle';
import {Logger2} from 'src/logger';
import {ReactRenderStorage} from 'src/modules/react-renderer';
import {Action, formatter} from 'src/shortcuts';
import {DirectiveSyntaxContext} from 'src/utils/directive';
import {EventEmitter} from 'src/utils/event-emitter';
import {TabFocusModeState} from 'src/utils/tab-focus-mode';

import type {EditorEventMap} from '../shared/events';

import {MarkupCore} from './MarkupCore';
import type {MarkupCoreOptions} from './types';

vi.hoisted(() => {
    Object.defineProperty(window.navigator, 'platform', {value: 'MacIntel', configurable: true});
});

describe('MarkupCore: Tab focus mode', () => {
    const cores = new Set<MarkupCore>();

    afterEach(() => {
        for (const core of cores) core.destroy();
        cores.clear();
        vi.restoreAllMocks();
    });

    function createCore(
        state: TabFocusModeState | undefined,
        doc = '',
        markupConfig: MarkupCoreOptions['markupConfig'] = {},
    ) {
        const core = new MarkupCore(
            {
                preset: 'zero',
                logger: new Logger2(),
                renderStorage: new ReactRenderStorage(),
                directiveSyntax: new DirectiveSyntaxContext(undefined),
                tabFocusMode: state,
                markupConfig: {searchPanel: false, ...markupConfig},
            },
            new EventEmitter<EditorEventMap>(),
            () => doc,
        );
        cores.add(core);
        return core;
    }

    function getView(core: MarkupCore) {
        const view = core.getEditor().cm;
        document.body.append(view.dom);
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

    function pressTab(view: EditorView) {
        return pressKey(view, {key: 'Tab', code: 'Tab', keyCode: 9});
    }

    it('should preserve native Tab behavior without feature state', () => {
        const setTabFocusMode = vi.spyOn(EditorView.prototype, 'setTabFocusMode');
        const core = createCore(undefined);
        const view = getView(core);

        expect(view.contentDOM.hasAttribute('aria-description')).toBe(false);
        expect(view.contentDOM.hasAttribute('aria-keyshortcuts')).toBe(false);
        expect(setTabFocusMode).not.toHaveBeenCalled();
        expect(
            pressKey(view, {
                key: 'M',
                code: 'KeyM',
                keyCode: 77,
                ctrlKey: true,
                shiftKey: true,
            }).defaultPrevented,
        ).toBe(false);
        expect(setTabFocusMode).not.toHaveBeenCalled();
        expect(pressTab(view).defaultPrevented).toBe(true);
        expect(view.state.sliceDoc()).toBe('\t');

        view.setTabFocusMode(true);

        expect(setTabFocusMode).toHaveBeenCalledExactlyOnceWith(true);
        expect(pressTab(view).defaultPrevented).toBe(false);
        expect(view.state.sliceDoc()).toBe('\t');

        core.destroy();

        expect(setTabFocusMode).toHaveBeenCalledOnce();
    });

    it.each([false, true])(
        'should handle Opt+Shift+M with Tab focus mode enabled: %s',
        (enabled) => {
            const state = enabled ? new TabFocusModeState() : undefined;
            const view = getView(createCore(state, 'text'));

            const event = pressKey(view, {
                key: 'M',
                code: 'KeyM',
                keyCode: 77,
                altKey: true,
                shiftKey: true,
            });

            expect(event.defaultPrevented).toBe(!enabled);
            expect(pressTab(view).defaultPrevented).toBe(enabled);
            expect(view.state.sliceDoc()).toBe(enabled ? '\ttext' : 'text');
            expect(state?.getMode()).toBe(enabled ? 'indent' : undefined);
        },
    );

    it('should initialize default Tab attributes before the view is mounted', () => {
        const view = createCore(new TabFocusModeState()).getEditor().cm;
        const shortcut = formatter.toAriaKey(Action.ToggleTabFocusMode);

        expect(view.contentDOM.getAttribute('aria-description')).toBe(
            i18n('tab-focus-mode_hint', {shortcut: shortcut ?? ''}),
        );
        expect(view.contentDOM.getAttribute('aria-keyshortcuts')).toBe(shortcut);
    });

    it('should preserve native attributes and evaluate them once per update', () => {
        const attributes = vi.fn((view: EditorView) => ({
            'aria-description': view.state.doc.length ? 'Consumer description' : '',
            'aria-keyshortcuts': view.state.doc.length ? 'Alt+I' : 'Alt+U',
        }));
        const view = createCore(new TabFocusModeState(), 'Initial', {
            extensions: [EditorView.contentAttributes.of(attributes)],
        }).getEditor().cm;

        expect(view.contentDOM.getAttribute('aria-description')).toBe('Consumer description');
        expect(view.contentDOM.getAttribute('aria-keyshortcuts')).toBe('Alt+I');
        attributes.mockClear();

        view.dispatch({changes: {from: 0, to: view.state.doc.length, insert: ''}});

        expect(view.contentDOM.getAttribute('aria-description')).toBe('');
        expect(view.contentDOM.getAttribute('aria-keyshortcuts')).toBe('Alt+U');
        expect(attributes).toHaveBeenCalledExactlyOnceWith(view);
    });

    it('should toggle the shared mode once with the configured shortcut', () => {
        const state = new TabFocusModeState();
        const change = vi.fn();
        state.on('change', change);
        const view = getView(createCore(state));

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
            const view = getView(createCore(state));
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

    it.each(['indent', 'focus'] as const)(
        'should apply the initial %s mode to Tab handling',
        (mode) => {
            const state = new TabFocusModeState(mode);
            const view = getView(createCore(state));
            const event = pressTab(view);

            expect(event.defaultPrevented).toBe(mode === 'indent');
            expect(view.state.sliceDoc()).toBe(mode === 'indent' ? '\t' : '');
        },
    );

    it('should update Tab handling when the shared mode changes', () => {
        const state = new TabFocusModeState();
        const view = getView(createCore(state));
        const setTabFocusMode = vi.spyOn(view, 'setTabFocusMode');

        state.setMode('focus');

        expect(setTabFocusMode).toHaveBeenLastCalledWith(true);
        expect(pressTab(view).defaultPrevented).toBe(false);
        expect(view.state.sliceDoc()).toBe('');

        state.setMode('indent');

        expect(setTabFocusMode).toHaveBeenLastCalledWith(false);
        expect(pressTab(view).defaultPrevented).toBe(true);
        expect(view.state.sliceDoc()).toBe('\t');
    });

    it.each([false, true])(
        'should let Tab reach parent handlers in focus mode with Shift %s',
        (shiftKey) => {
            const state = new TabFocusModeState('focus');
            const doc = '\tText';
            const view = getView(createCore(state, doc));
            const handler = vi.fn();
            document.body.addEventListener('keydown', handler);
            onTestFinished(() => document.body.removeEventListener('keydown', handler));

            const event = pressKey(view, {key: 'Tab', code: 'Tab', keyCode: 9, shiftKey});

            expect(event.defaultPrevented).toBe(false);
            expect(handler).toHaveBeenCalledExactlyOnceWith(event);
            expect(view.state.sliceDoc()).toBe(doc);
        },
    );

    it('should allow nested widgets to handle Tab in focus mode', () => {
        const state = new TabFocusModeState('focus');
        const view = getView(createCore(state));
        const widget = document.createElement('button');
        const handler = vi.fn((event: KeyboardEvent) => event.preventDefault());
        widget.addEventListener('keydown', handler);
        view.dom.append(widget);
        const event = new KeyboardEvent('keydown', {
            key: 'Tab',
            code: 'Tab',
            keyCode: 9,
            bubbles: true,
            cancelable: true,
        });

        widget.dispatchEvent(event);

        expect(state.getMode()).toBe('focus');
        expect(event.defaultPrevented).toBe(true);
        expect(handler).toHaveBeenCalledExactlyOnceWith(event);
    });

    it('should subscribe only once when the view is created', () => {
        const state = new TabFocusModeState('focus');
        const core = createCore(state);

        expect(state.countOf('change')).toBe(0);

        const editor = core.getEditor();

        expect(state.countOf('change')).toBe(1);
        expect(core.getEditor()).toBe(editor);
        expect(state.countOf('change')).toBe(1);
    });

    it('should preserve the mode and remove listeners when a view is recreated', () => {
        const state = new TabFocusModeState('focus');
        const core = createCore(state);
        const oldView = getView(core);
        const setOldMode = vi.spyOn(oldView, 'setTabFocusMode');

        core.destroy();

        expect(state.countOf('change')).toBe(0);
        expect(state.getMode()).toBe('focus');

        const view = getView(core);

        expect(view).not.toBe(oldView);
        expect(state.countOf('change')).toBe(1);
        expect(pressTab(view).defaultPrevented).toBe(false);

        state.setMode('indent');

        expect(setOldMode).not.toHaveBeenCalled();
        expect(pressTab(view).defaultPrevented).toBe(true);
    });

    it('should unsubscribe before destroying the view', () => {
        const state = new TabFocusModeState('focus');
        const listenerCounts: number[] = [];
        const core = createCore(state, '', {
            extensions: [
                ViewPlugin.define(() => ({
                    destroy() {
                        listenerCounts.push(state.countOf('change'));
                        state.setMode('indent');
                    },
                })),
            ],
        });
        const view = getView(core);
        const setTabFocusMode = vi.spyOn(view, 'setTabFocusMode');

        core.destroy();

        expect(listenerCounts).toEqual([0]);
        expect(setTabFocusMode).not.toHaveBeenCalled();
    });

    it('should initialize with shared mode changes made during view construction', () => {
        const state = new TabFocusModeState();
        const listenerCounts: number[] = [];
        const core = createCore(state, '', {
            extensions: [
                ViewPlugin.define(() => {
                    listenerCounts.push(state.countOf('change'));
                    state.setMode('focus');
                    return {};
                }),
            ],
        });
        const view = getView(core);

        expect(listenerCounts).toEqual([0]);
        expect(state.countOf('change')).toBe(1);
        expect(pressTab(view).defaultPrevented).toBe(false);
        expect(view.state.sliceDoc()).toBe('');
    });
});
