import {type DependencyList, createRef, useLayoutEffect} from 'react';

import {searchPanelOpen} from '@codemirror/search';
import {EditorView, ViewPlugin} from '@codemirror/view';
import {ThemeProvider, Toaster, ToasterProvider} from '@gravity-ui/uikit';
import {type Root, createRoot} from 'react-dom/client';
import {renderToStaticMarkup} from 'react-dom/server';
import {act} from 'react-dom/test-utils';
import {afterEach, assert, beforeEach, describe, expect, it, onTestFinished, vi} from 'vitest';

import {configure} from 'src/configure';
import {Logger2, globalLogger} from 'src/logger';
import {ReactRendererFacet} from 'src/markup/codemirror/react-facet';
import {Action, formatter} from 'src/shortcuts';
import {ToolbarDataType} from 'src/toolbar';

import {MarkdownEditorView, type MarkdownEditorViewProps} from './MarkdownEditorView';
import {MarkdownEditorProvider, useMarkdownEditorContext} from './context';
import {
    type MarkdownMarkupEditorInstance,
    MarkdownMarkupEditorView,
    useMarkdownMarkupEditorContext,
} from './markup/public';
import type {MarkdownEditorInstance, MarkdownEditorOptions} from './types';
import {useMarkdownEditor} from './useMarkdownEditor';
import {
    type MarkdownWysiwygEditorEvents,
    type MarkdownWysiwygEditorInstance,
    MarkdownWysiwygEditorView,
    useMarkdownWysiwygEditorContext,
} from './wysiwyg/public';

type HarnessProps = {
    options: MarkdownEditorOptions;
    deps?: DependencyList;
    visible?: boolean;
    view?: Partial<MarkdownEditorViewProps>;
};

describe('MarkdownEditorView', () => {
    let root: Root;
    let container: HTMLDivElement;
    let testEditor: MarkdownEditorInstance;
    let markup: MarkdownMarkupEditorInstance;
    let wysiwyg: MarkdownWysiwygEditorInstance;
    const contextItem = {
        id: 'read-mode-contexts',
        type: ToolbarDataType.ReactComponent,
        width: 1,
        component: () => <ReadModeContexts />,
    } as const;
    const contextToolbar = {
        markupToolbarConfig: [[contextItem]],
        wysiwygToolbarConfig: [[contextItem]],
    };

    beforeEach(() => {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        container = document.createElement('div');
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        vi.clearAllTimers();
        vi.useRealTimers();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        configure({lang: undefined});
    });

    it('should require an instance from props or context', () => {
        expect(() => renderToStaticMarkup(<MarkdownEditorView stickyToolbar={false} />)).toThrow(
            'an instance of the editor must be passed through the props or context',
        );
    });

    it('should prefer the explicit instance without replacing the context', () => {
        const ref = createRef<HTMLDivElement>();
        let outer!: MarkdownEditorInstance;
        let nested: MarkdownEditorInstance | null = null;

        function Preview() {
            nested = useMarkdownEditorContext();
            return <ReadModeContexts />;
        }

        function Owner() {
            outer = useMarkdownEditor({initial: {markup: 'outer'}});
            const editor = useMarkdownEditor({
                initial: {mode: 'markup', markup: 'explicit', toolbarVisible: false},
                markupConfig: {renderPreview: () => <Preview />},
            });
            editor.changePreviewVisible(true);
            return (
                <MarkdownEditorProvider value={outer}>
                    <MarkdownEditorView
                        editor={editor}
                        ref={ref}
                        stickyToolbar={false}
                        settingsVisible={false}
                        qa="editor"
                        className="custom-editor"
                    />
                </MarkdownEditorProvider>
            );
        }

        act(() =>
            root.render(
                <ToasterProvider toaster={new Toaster()}>
                    <Owner />
                </ToasterProvider>,
            ),
        );

        expect(markup.getValue()).toBe('explicit');
        expect(wysiwyg.toolbarVisible).toBe(false);
        expect(nested).toBe(outer);
        expect(ref.current).toBe(container.firstElementChild);
        expect(ref.current?.getAttribute('data-qa')).toBe('editor');
        expect(ref.current?.classList.contains('custom-editor')).toBe(true);
    });

    it.each([
        ['the localized default', undefined, 'Добавьте вашу разметку'],
        ['the explicit', 'Custom placeholder', 'Custom placeholder'],
    ])('should capture and show %s markup placeholder', (_name, placeholder, expected) => {
        configure({lang: 'ru'});
        const markupConfig = {placeholder};
        const options: MarkdownEditorOptions = {
            initial: {mode: 'markup', toolbarVisible: false},
            markupConfig,
        };
        renderEditor({options, visible: false});

        markupConfig.placeholder = 'Changed placeholder';
        renderEditor({options});

        expect(container.querySelector('.cm-placeholder')?.textContent).toBe(expected);
    });

    it.each(['markup', 'wysiwyg'] as const)(
        'should keep the document and undo history when the %s view remounts',
        (mode) => {
            const options: MarkdownEditorOptions = {
                initial: {mode, markup: 'source', toolbarVisible: false},
            };
            renderEditor({options});
            const first = testEditor;
            act(() => testEditor.replace('updated'));

            renderEditor({options, visible: false});
            renderEditor({options});

            expect(testEditor).toBe(first);
            expect(testEditor.getValue()).toBe('updated');
            act(() => pressShortcut('z', 'KeyZ'));
            expect(testEditor.getValue()).toBe('source');
        },
    );

    it.each(['markup', 'wysiwyg'] as const)(
        'should keep a late %s upload away from the replacement instance',
        async (mode) => {
            vi.useFakeTimers();
            let finishUpload!: (result: {url: string}) => void;
            const uploadFile = vi.fn(
                () =>
                    new Promise<{url: string}>((resolve) => {
                        finishUpload = resolve;
                    }),
            );
            renderWithModeContexts({initial: {mode}, handlers: {uploadFile}}, [1]);
            const previous = {markup, wysiwyg}[mode];
            const file = new File(['text'], 'test.txt', {type: 'text/plain'});
            await act(async () => {
                const event = new Event('paste', {bubbles: true, cancelable: true});
                Object.defineProperty(event, 'clipboardData', {
                    value: {files: [file], types: ['Files'], getData: () => ''},
                });
                getContent().dispatchEvent(event);
            });
            expect(uploadFile).toHaveBeenCalledWith(file);

            renderWithModeContexts({initial: {mode, markup: 'new document'}}, [2]);
            const replacement = {markup, wysiwyg}[mode];
            expect(replacement).not.toBe(previous);
            const changes = observe('change');
            await act(async () => {
                finishUpload({url: 'https://example.com/test.txt'});
                await vi.advanceTimersByTimeAsync(1000);
            });

            expect(testEditor.getValue()).toBe('new document');
            expect(replacement.getValue()).toBe('new document');
            expect(changes).toEqual({owner: [], markup: [], wysiwyg: []});
        },
    );

    it('should recover the initial markup after lazy WYSIWYG initialization fails', async () => {
        vi.useFakeTimers();
        const error = new Error('extension initialization failed');
        const handleError = (event: ErrorEvent) => {
            if (event.error === error) event.preventDefault();
        };
        window.addEventListener('error', handleError);
        onTestFinished(() => window.removeEventListener('error', handleError));
        const errors: unknown[] = [];
        const logger = new Logger2();
        logger.on('error', (data) => errors.push(data.error));
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        renderEditor({
            options: {
                initial: {markup: 'source', toolbarVisible: false},
                logger,
                wysiwygConfig: {
                    extensions: () => {
                        throw error;
                    },
                },
            },
        });
        const modes: unknown[] = [];
        testEditor.on('change-editor-mode', (value) => modes.push(value));

        await act(async () => {
            await vi.advanceTimersByTimeAsync(1);
        });

        expect(testEditor.currentMode).toBe('markup');
        expect(testEditor.getValue()).toBe('source');
        expect(container.querySelector('.cm-content')?.textContent).toBe('source');
        expect(errors).toContain(error);
        expect(modes).toEqual([]);
    });

    it.each([true, false])(
        'should preserve markup search notification behavior with emit %s',
        async (emit) => {
            vi.useFakeTimers();
            document.body.appendChild(container);
            let searchOpen = false;
            renderEditor({
                options: {
                    initial: {mode: 'markup', markup: 'source', toolbarVisible: false},
                    markupConfig: {
                        extensions: [
                            EditorView.updateListener.of((update) => {
                                searchOpen = searchPanelOpen(update.state);
                            }),
                        ],
                    },
                },
                view: {settingsVisible: true},
            });
            await act(async () => pressShortcut('f', 'KeyF'));
            expect(document.querySelector('[data-qa="g-md-search-panel"]')).not.toBeNull();

            act(() => testEditor.setEditorMode('wysiwyg', {emit}));

            expect(searchOpen).toBe(!emit);
        },
    );

    it('should replace fullscreen preview with the source and one split preview', () => {
        document.body.appendChild(container);
        renderEditor({
            options: {
                initial: {mode: 'markup', markup: 'source', toolbarVisible: false},
                markupConfig: {
                    renderPreview: ({mode}) => <ReadModeContexts>{mode}</ReadModeContexts>,
                    splitMode: 'vertical',
                },
            },
            view: {settingsVisible: ['split']},
        });
        act(() => testEditor.changePreviewVisible(true));
        expect(container.querySelector('output')?.textContent).toBe('preview');
        const changes = vi.fn();
        testEditor.on('change-preview-visible', changes);
        testEditor.on('change-split-mode-enabled', changes);
        const markupChanges = vi.fn();
        markup.on('change-preview-visible', markupChanges);
        markup.on('change-split-mode-enabled', markupChanges);

        toggleSetting('split-mode');

        act(() => markup.changePreviewVisible());
        expect(markup.previewVisible).toBe(false);
        expect(changes.mock.calls).toEqual([[{visible: false}], [{splitModeEnabled: true}]]);
        expect(markupChanges.mock.calls).toEqual(changes.mock.calls);
        expect(getContent().textContent).toBe('source');
        expect(
            Array.from(container.querySelectorAll('output'), (node) => node.textContent),
        ).toEqual(['split']);
    });

    it('should keep preview open when the submit shortcut is pressed on a preview button', () => {
        const button = createRef<HTMLButtonElement>();
        const options: MarkdownEditorOptions = {
            initial: {mode: 'markup', toolbarVisible: false},
            markupConfig: {renderPreview: () => <button ref={button}>Preview action</button>},
        };
        document.body.appendChild(container);
        renderEditor({options, view: {enableSubmitInPreview: true}});
        act(() => testEditor.changePreviewVisible(true));
        expect(document.activeElement).toBe(container.firstElementChild);
        renderEditor({options, view: {enableSubmitInPreview: true, hidePreviewAfterSubmit: true}});
        const submit = vi.fn();
        testEditor.on('submit', submit);

        const previewButton = button.current;
        if (!previewButton) throw new Error('Preview button is missing');
        previewButton.focus();
        expect(document.activeElement).toBe(previewButton);
        act(() => pressShortcut('Enter', 'Enter', previewButton));

        expect(submit).not.toHaveBeenCalled();
        expect(testEditor.previewVisible).toBe(true);
    });

    it.each([false, true])(
        'should respect enableSubmitInPreview=%s when the wrapper has focus',
        (enableSubmitInPreview) => {
            document.body.appendChild(container);
            renderEditor({
                options: {
                    initial: {mode: 'markup', toolbarVisible: false},
                    markupConfig: {renderPreview: () => <ReadModeContexts />},
                },
                view: {enableSubmitInPreview, hidePreviewAfterSubmit: true},
            });
            act(() => testEditor.changePreviewVisible(true));
            const wrapper = container.firstElementChild;
            if (!wrapper) throw new Error('Editor wrapper is missing');
            expect(document.activeElement).toBe(wrapper);
            const submit = observe('submit');

            act(() => pressShortcut('Enter', 'Enter', wrapper));

            const received = enableSubmitInPreview ? [null] : [];
            expect(submit).toEqual({owner: received, markup: received, wysiwyg: []});
            expect(testEditor.previewVisible).toBe(!enableSubmitInPreview);
        },
    );

    it('should log and publish a toolbar action for its original mode after the action switches modes', () => {
        const logger = new Logger2();
        const actions: Logger2.ActionData[] = [];
        logger.on('action', (data) => actions.push(data));
        const originalAction = globalLogger.action;
        const globalActions: Logger2.ActionData[] = [];
        globalLogger.setLogger({action: (data) => globalActions.push(data)});
        onTestFinished(() => globalLogger.setLogger({action: originalAction}));
        const options: MarkdownEditorOptions = {initial: {mode: 'markup'}, mobile: true, logger};
        const view: Partial<MarkdownEditorViewProps> = {
            markupToolbarConfig: [
                [
                    contextItem,
                    {
                        id: 'test-action',
                        type: ToolbarDataType.SingleButton,
                        title: 'Test action',
                        icon: {data: () => <svg />},
                        exec: () => testEditor.setEditorMode('wysiwyg'),
                        isActive: () => false,
                        isEnable: () => true,
                        qa: 'test-action',
                    },
                ],
            ],
            markupHiddenActionsConfig: [],
        };
        renderEditor({options, view});
        const published = observe('toolbar-action');
        renderEditor({options, view: {...view, className: 'updated'}});
        const button = container.querySelector<HTMLButtonElement>('[data-qa="test-action"]');
        expect(button).not.toBeNull();
        act(() => button?.click());

        const action = {id: 'test-action', editorMode: 'markup', attrs: undefined};
        expect(published).toEqual({owner: [action], markup: [action], wysiwyg: []});
        expect(actions).toEqual([{mode: 'markup', source: 'toolbar', action: 'test-action'}]);
        expect(globalActions).toEqual(actions);
    });

    it.each(['markup', 'wysiwyg'] as const)(
        'should publish inactive document edits only to their mode and the owner with %s active',
        (activeMode) => {
            renderWithModeContexts({initial: {mode: activeMode, markup: 'active'}});
            const inactiveMode = activeMode === 'markup' ? 'wysiwyg' : 'markup';
            const inactive = {markup, wysiwyg}[inactiveMode];
            const changes = observe('change');
            const {getValue} = inactive;

            act(() => inactive.replace('inactive'));

            expect(getValue()).toBe('inactive');
            expect(testEditor.getValue()).toBe('active');
            expect(changes).toEqual({owner: [null], [inactiveMode]: [null], [activeMode]: []});

            act(() => testEditor.setEditorMode(inactiveMode));

            expect(getValue()).toBe('active');
            expect(inactive).toBe({markup, wysiwyg}[inactiveMode]);
        },
    );

    it('should read both contexts and subscribe in preview before either engine is created', () => {
        const initMarkup = vi.fn(() => ({}));
        const initWysiwyg = vi.fn(() => undefined);
        const options: MarkdownEditorOptions = {
            initial: {mode: 'markup', markup: 'source', toolbarVisible: false},
            markupConfig: {
                extensions: [ViewPlugin.define(initMarkup)],
                renderPreview: () => <ReadModeContexts />,
            },
            wysiwygConfig: {extensions: initWysiwyg},
        };
        renderEditor({options, visible: false});
        testEditor.changePreviewVisible(true);
        renderEditor({options});
        observe('change');
        expect(initMarkup).not.toHaveBeenCalled();
        expect(initWysiwyg).not.toHaveBeenCalled();

        expect(wysiwyg.getValue()).toBe('source');
        expect(initWysiwyg).toHaveBeenCalledOnce();
        expect(testEditor.currentMode).toBe('markup');
        expect(initMarkup).not.toHaveBeenCalled();
    });

    it.each(['markup', 'wysiwyg'] as const)(
        'should deliver shortcuts from the inactive %s engine to its mode context inside an extension',
        (mode) => {
            const extension = ViewPlugin.define(({state}) => {
                const item = state
                    .facet(ReactRendererFacet)
                    .createItem('probe', () => <ReadModeContexts>extension</ReadModeContexts>);
                return {destroy: () => item.remove()};
            });
            renderEditor({
                options: {
                    initial: {mode, toolbarVisible: false},
                    markupConfig: {extensions: [extension], searchPanel: false},
                    wysiwygConfig: {searchPanel: false},
                },
            });
            const content = getContent();
            const otherMode = mode === 'markup' ? 'wysiwyg' : 'markup';
            act(() => testEditor.setEditorMode(otherMode));
            expect(container.querySelector('output')?.textContent).toBe('extension');
            const submit = observe('submit');
            const cancel = observe('cancel');

            act(() => {
                pressShortcut('Enter', 'Enter', content);
                content.dispatchEvent(
                    new KeyboardEvent('keydown', {key: 'Escape', code: 'Escape', bubbles: true}),
                );
            });

            const expected = {owner: [null], [mode]: [null], [otherMode]: []};
            expect(submit).toEqual(expected);
            expect(cancel).toEqual(expected);
        },
    );

    it('should report opening before closing when an inactive markup listener toggles preview', () => {
        renderWithModeContexts({markupConfig: {renderPreview: () => <output />}});
        const ownerChanges: boolean[] = [];
        const markupChanges: boolean[] = [];
        const close = ({visible}: {visible: boolean}) => {
            if (visible) markup.changePreviewVisible();
        };
        markup.on('change-preview-visible', close);
        markup.on('change-preview-visible', ({visible}) => markupChanges.push(visible));
        testEditor.on('change-preview-visible', ({visible}) => ownerChanges.push(visible));

        act(() => markup.changePreviewVisible());
        markup.off('change-preview-visible', close);
        act(() => markup.changePreviewVisible(true));
        act(() => markup.changePreviewVisible(true));

        expect(testEditor.currentMode).toBe('wysiwyg');
        expect(ownerChanges).toEqual([true, false, true]);
        expect(markupChanges).toEqual(ownerChanges);
        expect(container.querySelector('output')).not.toBeNull();
    });

    it('should share toolbar visibility and Tab navigation across mode contexts', () => {
        document.body.appendChild(container);
        renderEditor({
            options: {mobile: true, experimental: {tabFocusMode: true}},
            view: {...contextToolbar, settingsVisible: ['toolbar']},
        });
        const toolbar = observe('change-toolbar-visibility');
        const tabMode = observe('change-tab-focus-mode');

        act(() => markup.setTabFocusMode('focus'));
        toggleSetting('toolbar');

        for (const api of [testEditor, markup, wysiwyg]) {
            expect(api.toolbarVisible).toBe(false);
            expect(api.tabFocusMode).toBe('focus');
        }
        const hidden = [{visible: false}];
        expect(toolbar).toEqual({owner: hidden, markup: hidden, wysiwyg: hidden});
        expect(tabMode).toEqual({owner: [null], markup: [null], wysiwyg: [null]});
    });

    it.each(['markup', 'wysiwyg'] as const)(
        'should reject a second View through the %s context',
        (mode) => {
            renderWithModeContexts();
            const view =
                mode === 'markup' ? (
                    <MarkdownMarkupEditorView editor={markup} stickyToolbar={false} />
                ) : (
                    <MarkdownWysiwygEditorView editor={wysiwyg} stickyToolbar={false} />
                );
            expect(() => renderToStaticMarkup(view)).toThrow(/standalone|one View/);
        },
    );

    describe.each([
        {flag: 'unset', experimental: undefined},
        {flag: 'false', experimental: {tabFocusMode: false}},
    ] as const)('with the Tab focus flag $flag', ({experimental}) => {
        it.each([
            {mode: 'wysiwyg', mobile: false},
            {mode: 'markup', mobile: false},
            {mode: 'wysiwyg', mobile: true},
            {mode: 'markup', mobile: true},
        ] as const)(
            'should omit Tab focus UI and preserve consumer attributes in $mode mode with mobile $mobile',
            async ({mode, mobile}) => {
                document.body.appendChild(container);
                const options: MarkdownEditorOptions = {
                    initial: {mode, tabFocusMode: 'focus', toolbarVisible: false},
                    experimental,
                    mobile,
                };
                renderEditor({options, visible: false});
                const on = vi.spyOn(testEditor, 'on');
                renderEditor({options, view: {settingsVisible: ['tab-focus']}});

                expect(testEditor.tabFocusMode).toBe('indent');
                expect(getContent().hasAttribute('aria-description')).toBe(false);
                expect(getContent().hasAttribute('aria-keyshortcuts')).toBe(false);
                expect(
                    container.querySelector('span.g-md-visually-hidden[role="status"]'),
                ).toBeNull();
                expect(on).not.toHaveBeenCalledWith('change-tab-focus-mode', expect.any(Function));

                const changes = vi.fn();
                testEditor.on('change-tab-focus-mode', changes);
                act(() => testEditor.setTabFocusMode('focus'));

                expect(testEditor.tabFocusMode).toBe('indent');
                expect(changes).not.toHaveBeenCalled();

                await act(async () => getSettingsButton().click());
                const settings = document.querySelector('[data-qa="g-md-settings-content"]');
                expect(settings).not.toBeNull();
                expect(settings?.querySelector('input[type="checkbox"]')).toBeNull();

                const attributes = {
                    'aria-description': 'Consumer description',
                    'aria-describedby': 'consumer-help',
                    'aria-keyshortcuts': 'Alt+S',
                };
                renderEditor({
                    options,
                    view: {settingsVisible: ['tab-focus'], contenteditableAttributes: attributes},
                });

                for (const [name, value] of Object.entries(attributes)) {
                    expect(getContent().getAttribute(name)).toBe(value);
                }
            },
        );
    });

    describe('Tab focus mode announcements', () => {
        const focusMessage = 'Enabled Tab navigation';
        const indentMessage = 'Disabled Tab navigation';

        function renderTabFocusEditor(props: HarnessProps) {
            renderEditor({
                ...props,
                options: {
                    ...props.options,
                    experimental: {...props.options.experimental, tabFocusMode: true},
                },
            });
        }

        beforeEach(() => {
            configure({lang: 'en'});
        });

        it.each(['wysiwyg', 'markup'] as const)(
            'should preserve static input attributes passed to the hook in %s mode',
            (mode) => {
                const attributes = Object.freeze({
                    'aria-description': 'Consumer description',
                    'aria-describedby': 'consumer-help',
                    'aria-keyshortcuts': 'Alt+S',
                    'aria-label': 'Consumer editor',
                });
                renderTabFocusEditor({
                    options: {
                        initial: {mode, toolbarVisible: false},
                        wysiwygConfig: {extensionOptions: {baseStyles: {attributes}}},
                        markupConfig: {extensions: [EditorView.contentAttributes.of(attributes)]},
                    },
                });

                const content = getContent();
                for (const [name, value] of Object.entries(attributes)) {
                    expect(content.getAttribute(name)).toBe(value);
                }
            },
        );

        it('should announce the current mode after a nested mode change', () => {
            const options: MarkdownEditorOptions = {
                initial: {mode: 'markup', toolbarVisible: false},
            };
            renderTabFocusEditor({options, visible: false});
            const editor = testEditor;

            editor.on('change-tab-focus-mode', () => {
                if (editor.tabFocusMode === 'focus') editor.setTabFocusMode('indent');
            });

            renderTabFocusEditor({options});
            act(() => editor.setTabFocusMode('focus'));

            expect(editor.tabFocusMode).toBe('indent');
            expect(getAnnouncer().textContent).toBe(indentMessage);
        });

        it.each([
            {initialMode: 'indent', mode: 'focus', message: focusMessage},
            {initialMode: 'focus', mode: 'indent', message: indentMessage},
        ] as const)(
            'should announce $initialMode to $mode changes from an owner layout effect',
            ({initialMode, mode, message}) => {
                function Owner() {
                    const editor = useMarkdownEditor({
                        experimental: {tabFocusMode: true},
                        initial: {
                            mode: 'markup',
                            tabFocusMode: initialMode,
                            toolbarVisible: false,
                        },
                    });
                    testEditor = editor;
                    useLayoutEffect(() => {
                        editor.setTabFocusMode(mode);
                    }, [editor]);
                    return (
                        <MarkdownEditorView
                            editor={editor}
                            stickyToolbar={false}
                            settingsVisible={false}
                        />
                    );
                }

                act(() =>
                    root.render(
                        <ToasterProvider toaster={new Toaster()}>
                            <ThemeProvider>
                                <Owner />
                            </ThemeProvider>
                        </ToasterProvider>,
                    ),
                );

                expect(testEditor.tabFocusMode).toBe(mode);
                expect(getAnnouncer().textContent).toBe(message);
            },
        );

        it.each(['indent', 'focus'] as const)(
            'should apply the initial %s Tab mode synchronously when markup is created',
            (tabFocusMode) => {
                renderTabFocusEditor({
                    options: {initial: {mode: 'markup', tabFocusMode, toolbarVisible: false}},
                });
                const event = new KeyboardEvent('keydown', {
                    key: 'Tab',
                    code: 'Tab',
                    keyCode: 9,
                    bubbles: true,
                    cancelable: true,
                });

                act(() => getContent().dispatchEvent(event));

                expect(event.defaultPrevented).toBe(tabFocusMode === 'indent');
                expect(testEditor.getValue()).toBe(tabFocusMode === 'indent' ? '\t' : '');
            },
        );

        it.each(['wysiwyg', 'markup'] as const)(
            'should ignore the Tab mode shortcut in the settings popup for %s mode',
            async (mode) => {
                document.body.appendChild(container);
                renderTabFocusEditor({
                    options: {initial: {mode, toolbarVisible: false}},
                    view: {settingsVisible: ['tab-focus']},
                });
                await act(async () => getSettingsButton().click());
                const checkbox = document.querySelector<HTMLInputElement>(
                    '[data-qa="g-md-settings-content"] input[type="checkbox"]',
                );
                if (!checkbox) throw new Error('Tab focus checkbox is missing');
                const changes = vi.fn();
                testEditor.on('change-tab-focus-mode', changes);
                const press = () => {
                    const event = new KeyboardEvent('keydown', {
                        key: 'm',
                        code: 'KeyM',
                        keyCode: 77,
                        ctrlKey: true,
                        bubbles: true,
                        cancelable: true,
                    });
                    act(() => checkbox.dispatchEvent(event));
                    return event;
                };

                act(() => checkbox.focus());
                expect(document.activeElement).toBe(checkbox);
                expect(press().defaultPrevented).toBe(false);
                expect(testEditor.tabFocusMode).toBe('indent');
                expect(checkbox.checked).toBe(false);
                expect(changes).not.toHaveBeenCalled();

                act(() => checkbox.click());
                expect(testEditor.tabFocusMode).toBe('focus');
                expect(checkbox.checked).toBe(true);

                expect(press().defaultPrevented).toBe(false);
                expect(testEditor.tabFocusMode).toBe('focus');
                expect(checkbox.checked).toBe(true);
                expect(changes.mock.calls).toEqual([[null]]);
            },
        );

        it('should share the Tab mode between both engines after keyboard changes', async () => {
            renderTabFocusEditor({
                options: {initial: {tabFocusMode: 'focus', toolbarVisible: false}},
            });
            const changes = vi.fn();
            testEditor.on('change-tab-focus-mode', changes);
            const pressTab = () => {
                const event = new KeyboardEvent('keydown', {
                    key: 'Tab',
                    code: 'Tab',
                    keyCode: 9,
                    bubbles: true,
                    cancelable: true,
                });
                act(() => getContent().dispatchEvent(event));
                return event.defaultPrevented;
            };

            expect(pressTab()).toBe(false);
            await act(async () => testEditor.setEditorMode('markup'));
            expect(testEditor.tabFocusMode).toBe('focus');
            expect(pressTab()).toBe(false);

            await act(async () => pressShortcut('m', 'KeyM'));
            expect(testEditor.tabFocusMode).toBe('indent');
            expect(pressTab()).toBe(true);
            await act(async () => testEditor.setEditorMode('wysiwyg'));
            expect(testEditor.tabFocusMode).toBe('indent');
            expect(pressTab()).toBe(true);

            await act(async () => pressShortcut('m', 'KeyM'));
            expect(pressTab()).toBe(false);
            await act(async () => testEditor.setEditorMode('markup'));
            expect(testEditor.tabFocusMode).toBe('focus');
            expect(pressTab()).toBe(false);
            expect(changes.mock.calls).toEqual([[null], [null]]);
        });

        it.each(['indent', 'focus'] as const)(
            'should mount one empty live region outside the editor with initial mode %s',
            (tabFocusMode) => {
                renderTabFocusEditor({options: {initial: {tabFocusMode, toolbarVisible: false}}});
                const announcer = getAnnouncer();
                const editorElement = container.querySelector('.g-md-editor-component');

                expect(
                    container.querySelectorAll('span.g-md-visually-hidden[role="status"]'),
                ).toHaveLength(1);
                expect(container.querySelectorAll('span.g-md-visually-hidden')).toHaveLength(1);
                expect(announcer.tagName).toBe('SPAN');
                expect(announcer.getAttribute('role')).toBe('status');
                expect(announcer.getAttribute('aria-live')).toBe('polite');
                expect(announcer.textContent).toBe('');
                expect(announcer.previousElementSibling).toBe(editorElement);
                expect(announcer.closest('[role="button"], [contenteditable]')).toBeNull();
            },
        );

        describe.each([
            {lang: 'en', focus: focusMessage, indent: indentMessage},
            {
                lang: 'ru',
                focus: 'Включена навигация по Tab',
                indent: 'Выключена навигация по Tab',
            },
        ] as const)('in $lang', ({lang, focus, indent}) => {
            it.each([
                {mode: 'wysiwyg', mobile: false},
                {mode: 'markup', mobile: false},
                {mode: 'wysiwyg', mobile: true},
                {mode: 'markup', mobile: true},
            ] as const)(
                'should expose localized Tab attributes without reactive props in $mode mode with mobile $mobile',
                ({mode, mobile}) => {
                    configure({lang});
                    renderTabFocusEditor({
                        options: {initial: {mode, toolbarVisible: false}, mobile},
                    });
                    const shortcut = formatter.toAriaKey(Action.ToggleTabFocusMode);
                    const description =
                        lang === 'en'
                            ? `Press ${shortcut} to toggle Tab navigation.`
                            : `Нажмите ${shortcut}, чтобы переключить навигацию по Tab.`;

                    expect(getContent().getAttribute('aria-description')).toBe(description);
                    expect(getContent().getAttribute('aria-keyshortcuts')).toBe(shortcut);
                    expect(getContent().hasAttribute('aria-describedby')).toBe(false);
                },
            );

            it.each(['wysiwyg', 'markup'] as const)(
                'should announce API and keyboard changes in %s mode',
                async (mode) => {
                    configure({lang});
                    renderTabFocusEditor({options: {initial: {mode, toolbarVisible: false}}});
                    const announcer = getAnnouncer();

                    act(() => testEditor.setTabFocusMode('focus'));
                    expect(announcer.textContent).toBe(focus);

                    await act(async () => pressShortcut('m', 'KeyM'));

                    expect(testEditor.tabFocusMode).toBe('indent');
                    expect(getAnnouncer()).toBe(announcer);
                    expect(announcer.textContent).toBe(indent);
                },
            );
        });

        it('should keep the live region across editor and preview mode changes with hidden settings', () => {
            renderTabFocusEditor({
                options: {
                    initial: {mode: 'wysiwyg', toolbarVisible: false},
                    markupConfig: {renderPreview: () => <span data-qa="preview">Preview</span>},
                },
            });
            const announcer = getAnnouncer();
            act(() => testEditor.setTabFocusMode('focus'));

            act(() => testEditor.setEditorMode('markup'));
            expect(getAnnouncer()).toBe(announcer);
            expect(announcer.textContent).toBe(focusMessage);

            act(() => testEditor.changePreviewVisible(true));
            expect(container.querySelector('[data-qa="preview"]')).not.toBeNull();
            expect(getAnnouncer()).toBe(announcer);
            expect(announcer.textContent).toBe(focusMessage);

            act(() => testEditor.changePreviewVisible(false));
            expect(container.querySelector('[data-qa="preview"]')).toBeNull();
            expect(getAnnouncer()).toBe(announcer);
            expect(announcer.textContent).toBe(focusMessage);
        });

        it('should leave the live region unchanged while editing or selecting the same Tab mode', async () => {
            renderTabFocusEditor({options: {initial: {mode: 'markup', toolbarVisible: false}}});
            act(() => testEditor.setTabFocusMode('focus'));
            const announcer = getAnnouncer();
            const onMutation = vi.fn();
            const observer = new MutationObserver(onMutation);
            observer.observe(announcer, {childList: true, characterData: true, subtree: true});
            onTestFinished(() => observer.disconnect());

            await act(async () => {
                testEditor.replace('Updated document');
                testEditor.setTabFocusMode('focus');
            });

            expect(testEditor.getValue()).toBe('Updated document');
            expect(getAnnouncer()).toBe(announcer);
            expect(announcer.textContent).toBe(focusMessage);
            expect(onMutation).not.toHaveBeenCalled();
        });

        it('should reset the announcement and unsubscribe when the editor instance changes', () => {
            renderTabFocusEditor({options: {initial: {toolbarVisible: false}}, deps: [1]});
            const previousEditor = testEditor;
            act(() => previousEditor.setTabFocusMode('focus'));
            expect(getAnnouncer().textContent).toBe(focusMessage);
            const off = vi.spyOn(previousEditor, 'off');

            renderTabFocusEditor({
                options: {initial: {tabFocusMode: 'focus', toolbarVisible: false}},
                deps: [2],
            });

            expect(testEditor).not.toBe(previousEditor);
            expect(getAnnouncer().textContent).toBe('');
            expect(off).toHaveBeenCalledWith('change-tab-focus-mode', expect.any(Function));

            act(() => previousEditor.setTabFocusMode('indent'));
            expect(testEditor.tabFocusMode).toBe('focus');
            expect(getAnnouncer().textContent).toBe('');

            act(() => testEditor.setTabFocusMode('indent'));
            expect(getAnnouncer().textContent).toBe(indentMessage);
        });
    });

    function getAnnouncer() {
        const announcer = container.querySelector<HTMLSpanElement>(
            'span.g-md-visually-hidden[role="status"]',
        );
        if (!announcer) throw new Error('Tab focus mode announcer is missing');
        return announcer;
    }

    function renderWithModeContexts(options: MarkdownEditorOptions = {}, deps?: DependencyList) {
        renderEditor({options: {mobile: true, ...options}, view: contextToolbar, deps});
    }

    function observe(event: keyof MarkdownWysiwygEditorEvents) {
        const events: Record<'owner' | 'markup' | 'wysiwyg', unknown[]> = {
            owner: [],
            markup: [],
            wysiwyg: [],
        };
        testEditor.on(event, (value) => events.owner.push(value));
        markup.on(event, (value) => events.markup.push(value));
        wysiwyg.on(event, (value) => events.wysiwyg.push(value));
        return events;
    }

    function ReadModeContexts({children}: {children?: string}) {
        const markupContext = useMarkdownMarkupEditorContext();
        const wysiwygContext = useMarkdownWysiwygEditorContext();
        assert(
            markupContext && wysiwygContext,
            'Expected both mode contexts inside MarkdownEditorView',
        );
        markup = markupContext;
        wysiwyg = wysiwygContext;
        return children === undefined ? null : <output>{children}</output>;
    }

    function pressShortcut(key: string, code: string, target: Element = getContent()) {
        target.dispatchEvent(
            new KeyboardEvent('keydown', {
                key,
                code,
                keyCode: code.startsWith('Key') ? code.charCodeAt(3) : 0,
                ctrlKey: true,
                bubbles: true,
                cancelable: true,
            }),
        );
    }

    function getSettingsButton() {
        const button = container.querySelector<HTMLButtonElement>(
            '[data-qa="g-md-settings-button"]',
        );
        assert(button, 'Settings button is missing');
        return button;
    }

    function toggleSetting(name: 'split-mode' | 'toolbar') {
        act(() => getSettingsButton().click());
        const input = document.querySelector<HTMLInputElement>(
            `.g-md-settings-content__${name} input`,
        );
        assert(input, `Setting ${name} is missing`);
        act(() => input.click());
    }

    function getContent() {
        const content = container.querySelector<HTMLElement>('[contenteditable="true"]');
        if (!content) throw new Error('Editor content is missing');
        return content;
    }

    function renderEditor(props: HarnessProps) {
        act(() =>
            root.render(
                <ToasterProvider toaster={new Toaster()}>
                    <ThemeProvider>
                        <Harness {...props} />
                    </ThemeProvider>
                </ToasterProvider>,
            ),
        );
    }

    function Harness({options, deps, visible = true, view}: HarnessProps) {
        testEditor = useMarkdownEditor(options, deps);
        return visible ? (
            <MarkdownEditorView
                editor={testEditor}
                stickyToolbar={false}
                settingsVisible={false}
                {...view}
            />
        ) : null;
    }
});
