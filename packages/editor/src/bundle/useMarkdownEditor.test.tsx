import type {DependencyList} from 'react';

import {Prec} from '@codemirror/state';
import {type EditorView, ViewPlugin, keymap} from '@codemirror/view';
import {redo, undo} from 'prosemirror-history';
import {type Root, createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {Action, formatter} from 'src/common/shortcuts';
import type {Extension} from 'src/wysiwyg/core';
import {Bold} from 'src/wysiwyg/extensions/markdown/Bold';

import type {MarkdownEditorInstance, MarkdownEditorOptions} from './types';
import {useMarkdownEditor} from './useMarkdownEditor';

describe('useMarkdownEditor', () => {
    let root: Root;
    let editor: MarkdownEditorInstance;

    beforeEach(() => {
        vi.useFakeTimers();
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        root = createRoot(document.createElement('div'));
    });

    afterEach(() => {
        act(() => root.unmount());
        vi.clearAllTimers();
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('should use the live Markdown when changing native extensions in markup mode', () => {
        render({preset: 'zero', initial: {mode: 'markup', markup: 'original'}});
        editor.replace('**edited**');
        const change = vi.fn();
        editor.on('change', change);
        editor.setWysiwygExtensions([
            (builder) => builder.use(Bold, {}).configureMd((md) => md.enable('emphasis')),
        ]);
        expect(editor.currentMode).toBe('markup');
        expect(editor.getValue()).toBe('**edited**');
        expect(change).not.toHaveBeenCalled();
        editor.setEditorMode('wysiwyg');
        expect(editor._wysiwygView?.dom.querySelector('strong')?.textContent).toBe('edited');
        editor.setWysiwygExtensions([]);
        expect(editor._wysiwygView?.dom.querySelector('strong')).toBeNull();
        expect(editor.getValue()).toBe('**edited**');
    });

    it('should keep undo and redo across extension changes in markup mode', () => {
        render({preset: 'commonmark', initial: {mode: 'wysiwyg', markup: 'one'}});
        editor.moveCursor('end');
        const view = editor._wysiwygView;
        if (!view) throw new Error('Editable view is missing');
        view.dispatch(view.state.tr.insertText(' two', 4));
        expect(undo(view.state, view.dispatch)).toBe(true);
        editor.setEditorMode('markup');
        editor.setWysiwygExtensions([(b) => b.addKeymap(() => ({}))]);
        editor.setEditorMode('wysiwyg');
        expect(redo(view.state, view.dispatch)).toBe(true);
        expect(editor.getValue()).toBe('one two');
        editor.setEditorMode('markup');
        editor.replace('one two three');
        editor.setWysiwygExtensions([]);
        editor.setEditorMode('wysiwyg');
        expect(editor.getValue()).toBe('one two three');
        undo(view.state, view.dispatch);
        expect(editor.getValue()).toBe('one two');
        undo(view.state, view.dispatch);
        expect(editor.getValue()).toBe('one');
    });

    it('should capture options with the default dependencies', () => {
        render({initial: {mode: 'markup', markup: 'first'}});
        const first = editor;

        render({initial: {mode: 'wysiwyg', markup: 'second'}});

        expect(editor).toBe(first);
        expect(editor.currentMode).toBe('markup');
        expect(editor.getValue()).toBe('first');
    });

    it('should keep an extracted getValue function through mode changes', () => {
        render({initial: {mode: 'markup', markup: 'first'}});
        const {getValue} = editor;
        const changes: null[] = [];
        editor.on('change', (value) => changes.push(value));

        editor.setEditorMode('wysiwyg');
        editor.replace('second');

        expect(editor.currentMode).toBe('wysiwyg');
        expect(editor.getValue).toBe(getValue);
        expect(getValue()).toBe('second');
        expect(changes).toEqual([null]);
    });

    it('should use the existing initial state defaults', () => {
        render({});

        expect({
            mode: editor.currentMode,
            toolbar: editor.toolbarVisible,
            preview: editor.previewVisible,
            value: editor.getValue(),
            empty: editor.isEmpty(),
        }).toEqual({mode: 'wysiwyg', toolbar: true, preview: false, value: '', empty: true});
    });

    it.each(['markup', 'wysiwyg'] as const)(
        'should route document operations to the active %s mode',
        (mode) => {
            render({initial: {mode}});

            editor.replace('middle');
            editor.prepend('first');
            editor.append('last');

            expect(editor.getValue().trim()).toBe('first\n\nmiddle\n\nlast');
            expect(editor.isEmpty()).toBe(false);

            editor.clear();

            expect(editor.getValue()).toBe('');
            expect(editor.isEmpty()).toBe(true);
        },
    );

    it.each(['markup', 'wysiwyg'] as const)(
        'should insert at named document edges in %s mode',
        (mode) => {
            render({initial: {mode, markup: 'middle'}});
            editor.moveCursor('end');
            editor.insert('last');
            editor.moveCursor('start');
            editor.insert('first');

            expect(editor.getValue()).toBe('firstmiddlelast');
        },
    );

    it.each(['markup', 'wysiwyg'] as const)(
        'should position the cursor in transferred text before and after %s initialization',
        (mode) => {
            render({
                initial: {mode: mode === 'markup' ? 'wysiwyg' : 'markup', markup: 'old'},
                wysiwygConfig: {
                    extensions: (builder) =>
                        builder.configureMd((md) => {
                            md.core.ruler.push('source-lines', (state) => {
                                for (const token of state.tokens) {
                                    if (token.map) {
                                        token.attrSet('data-line', String(token.map[0]));
                                    }
                                }
                            });
                            return md;
                        }),
                },
            });
            editor.replace('first\n\nlast');
            editor.setEditorMode(mode);

            editor.moveCursor({line: 2});
            editor.insert('new-');
            expect(editor.getValue()).toBe('first\n\nnew-last');

            editor.moveCursor({line: 0});
            editor.insert('new-');
            expect(editor.getValue()).toBe('new-first\n\nnew-last');
        },
    );

    it('should create each mode only when it is used', () => {
        const initialized: string[] = [];
        render({
            initial: {mode: 'markup', markup: 'source'},
            markupConfig: {
                extensions: [
                    ViewPlugin.define(() => {
                        initialized.push('markup');
                        return {};
                    }),
                ],
            },
            wysiwygConfig: {
                extensions: () => {
                    initialized.push('wysiwyg');
                },
            },
        });

        expect(initialized).toEqual([]);
        expect(editor.getValue()).toBe('source');
        expect(initialized).toEqual(['markup']);

        editor.setEditorMode('wysiwyg');
        expect(initialized).toEqual(['markup']);
        expect(editor.getValue()).toBe('source');
        expect(initialized).toEqual(['markup', 'wysiwyg']);
        editor.getValue();
        expect(initialized).toEqual(['markup', 'wysiwyg']);
    });

    it('should pass the file upload handler to extensions through the context', () => {
        const uploadFile = vi.fn();
        let received: unknown;
        render({
            initial: {mode: 'wysiwyg'},
            handlers: {uploadFile},
            wysiwygConfig: {
                extensions: (builder) => {
                    received = builder.context.get('fileUploadHandler');
                },
            },
        });

        editor.getValue();
        expect(received).toBe(uploadFile);
    });

    it('should replace the instance, state and subscriptions when dependencies change', () => {
        render(
            {
                initial: {mode: 'markup', markup: 'first', toolbarVisible: false},
                markupConfig: {renderPreview: () => null},
            },
            [1],
        );
        const first = editor;
        editor.changePreviewVisible(true);
        const oldChanges: null[] = [];
        editor.on('change', (value) => oldChanges.push(value));

        render({initial: {mode: 'markup', markup: 'second'}}, [2]);
        expect(editor).not.toBe(first);
        expect(editor.getValue()).toBe('second');
        const newChanges: null[] = [];
        editor.on('change', (value) => newChanges.push(value));
        editor.replace('updated');

        expect(editor.toolbarVisible).toBe(true);
        expect(editor.previewVisible).toBe(false);
        expect(editor.getValue()).toBe('updated');
        expect(newChanges).toEqual([null]);
        expect(oldChanges).toEqual([]);
    });

    it('should synchronize both engines before public Tab mode events and preserve configured options', () => {
        const {markupViews, wysiwygView, wysiwygExtension, extensionOptions, getTabHandling} =
            createTabFocusViews();
        expect(markupViews).toHaveLength(1);
        expect(wysiwygExtension).toHaveBeenCalledOnce();
        expect(wysiwygExtension).toHaveBeenCalledWith(expect.anything(), {
            ...extensionOptions,
            mobile: false,
        });
        expect(wysiwygView.dom.getAttribute('data-consumer')).toBe('true');
        expect(getTabHandling()).toEqual({mode: 'focus', markup: false, wysiwyg: false});

        const changes: ReturnType<typeof getTabHandling>[] = [];
        editor.on('change-tab-focus-mode', () => {
            changes.push(getTabHandling());
        });

        editor.setTabFocusMode('indent');
        editor.setTabFocusMode('focus');

        expect(changes).toEqual([
            {mode: 'indent', markup: true, wysiwyg: true},
            {mode: 'focus', markup: false, wysiwyg: false},
        ]);
    });

    it('should expose the current mode and engine behavior to later listeners after a nested change', () => {
        const {getTabHandling} = createTabFocusViews('indent');
        const changes: ReturnType<typeof getTabHandling>[] = [];
        editor.on('change-tab-focus-mode', () => {
            if (editor.tabFocusMode === 'focus') editor.setTabFocusMode('indent');
        });
        editor.on('change-tab-focus-mode', () => {
            changes.push(getTabHandling());
        });

        editor.setTabFocusMode('focus');

        expect(editor.tabFocusMode).toBe('indent');
        expect(changes).toEqual([
            {mode: 'indent', markup: true, wysiwyg: true},
            {mode: 'indent', markup: true, wysiwyg: true},
        ]);
    });

    describe.each([undefined, false] as const)('when tabFocusMode is %s', (tabFocusMode) => {
        it.each(['markup', 'wysiwyg'] as const)(
            'should preserve native %s controls when Tab navigation is not enabled',
            (mode) => {
                const markupViews: EditorView[] = [];
                const shortcut = vi.fn(() => true);
                const tab = vi.fn(() => true);
                const cmShortcut = formatter.toCM(Action.ToggleTabFocusMode);
                const pmShortcut = formatter.toPM(Action.ToggleTabFocusMode);
                if (!cmShortcut || !pmShortcut) throw new Error('Tab focus shortcut is missing');

                render({
                    experimental: tabFocusMode === undefined ? undefined : {tabFocusMode},
                    initial: {mode, markup: 'Initial content', tabFocusMode: 'focus'},
                    markupConfig: {
                        extensions: [
                            ViewPlugin.define((view) => {
                                markupViews.push(view);
                                return {};
                            }),
                            Prec.highest(
                                keymap.of([
                                    {key: cmShortcut, run: shortcut},
                                    {key: 'Tab', run: tab},
                                ]),
                            ),
                        ],
                    },
                    wysiwygConfig: {
                        extensions: (builder) =>
                            builder.addKeymap(
                                () => ({[pmShortcut]: shortcut, Tab: tab}),
                                builder.Priority.Highest,
                            ),
                    },
                });
                editor.getValue();
                const content =
                    mode === 'markup' ? markupViews[0]?.contentDOM : editor._wysiwygView?.dom;
                if (!content) throw new Error('Editable view is missing');
                const changes = vi.fn();
                editor.on('change-tab-focus-mode', changes);

                expect(editor.tabFocusMode).toBe('indent');
                expect(content.hasAttribute('aria-description')).toBe(false);
                expect(content.hasAttribute('aria-keyshortcuts')).toBe(false);

                editor.setTabFocusMode('focus');
                const toggle = pressKey(content, {
                    key: 'm',
                    code: 'KeyM',
                    keyCode: 77,
                    ctrlKey: true,
                    shiftKey: pmShortcut.includes('shift-'),
                });
                const tabKey = pressKey(content, {key: 'Tab', code: 'Tab', keyCode: 9});

                expect(shortcut).toHaveBeenCalledOnce();
                expect(tab).toHaveBeenCalledOnce();
                expect(toggle.defaultPrevented).toBe(true);
                expect(tabKey.defaultPrevented).toBe(true);
                expect(editor.tabFocusMode).toBe('indent');
                expect(changes).not.toHaveBeenCalled();
            },
        );
    });

    it('should skip same-mode requests and veto only an explicit false', () => {
        const requests: {mode: string; reason: string}[] = [];
        let allow: false | undefined = false;
        render({
            initial: {mode: 'markup'},
            experimental: {
                beforeEditorModeChange: (request) => {
                    requests.push(request);
                    return allow;
                },
            },
        });

        editor.setEditorMode('markup');
        expect(requests).toEqual([]);
        editor.setEditorMode('wysiwyg');
        expect(editor.currentMode).toBe('markup');
        expect(requests).toEqual([{mode: 'wysiwyg', reason: 'manually'}]);

        allow = undefined;
        editor.setEditorMode('wysiwyg');
        expect(editor.currentMode).toBe('wysiwyg');
    });

    function createTabFocusViews(tabFocusMode: MarkdownEditorInstance['tabFocusMode'] = 'focus') {
        const markupViews: EditorView[] = [];
        const wysiwygExtension = vi.fn<Extension>((builder) => {
            builder.addKeymap(() => ({Tab: () => true}));
        });
        const extensionOptions = {baseStyles: {attributes: {'data-consumer': 'true'}}};
        render({
            experimental: {tabFocusMode: true},
            initial: {mode: 'markup', tabFocusMode},
            markupConfig: {
                extensions: [
                    ViewPlugin.define((view) => {
                        markupViews.push(view);
                        return {};
                    }),
                    Prec.highest(keymap.of([{key: 'Tab', run: () => true}])),
                ],
            },
            wysiwygConfig: {extensions: wysiwygExtension, extensionOptions},
        });
        editor.getValue();
        editor.setEditorMode('wysiwyg');
        editor.getValue();
        const markupView = markupViews[0];
        const wysiwygView = editor._wysiwygView;
        if (!markupView || !wysiwygView) throw new Error('Editable view is missing');
        const tab = {key: 'Tab', code: 'Tab', keyCode: 9};

        return {
            markupViews,
            wysiwygView,
            wysiwygExtension,
            extensionOptions,
            getTabHandling: () => ({
                mode: editor.tabFocusMode,
                markup: pressKey(markupView.contentDOM, tab).defaultPrevented,
                wysiwyg: pressKey(wysiwygView.dom, tab).defaultPrevented,
            }),
        };
    }

    function render(options: MarkdownEditorOptions, deps?: DependencyList) {
        act(() => root.render(<Harness options={options} deps={deps} />));
    }

    function pressKey(content: HTMLElement, init: KeyboardEventInit) {
        const event = new KeyboardEvent('keydown', {bubbles: true, cancelable: true, ...init});
        content.dispatchEvent(event);
        return event;
    }

    function Harness({options, deps}: {options: MarkdownEditorOptions; deps?: DependencyList}) {
        editor = useMarkdownEditor(options, deps);
        return null;
    }
});
