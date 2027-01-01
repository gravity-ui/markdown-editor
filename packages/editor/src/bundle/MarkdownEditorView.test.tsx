import {type DependencyList, createRef, useLayoutEffect} from 'react';

import {type CompletionResult, completionStatus, startCompletion} from '@codemirror/autocomplete';
import {searchPanelOpen} from '@codemirror/search';
import {EditorState} from '@codemirror/state';
import {EditorView, ViewPlugin} from '@codemirror/view';
import {
    LangProvider,
    Provider,
    ThemeProvider,
    Toaster,
    ToasterProvider,
    configure,
} from '@gravity-ui/uikit';
import {addLanguageKeysets} from '@gravity-ui/uikit/i18n';
import {TextSelection} from 'prosemirror-state';
import {type Root, createRoot} from 'react-dom/client';
import {renderToStaticMarkup} from 'react-dom/server';
import {act} from 'react-dom/test-utils';
import {afterEach, assert, beforeEach, describe, expect, it, onTestFinished, vi} from 'vitest';

import {MarkdownEditorError} from 'src/common';
import {Logger} from 'src/common/logger';
import {Action, formatter} from 'src/common/shortcuts';
import {ToolbarDataType} from 'src/common/toolbar';
import {ToolbarName} from 'src/common/toolbars/constants';

import {MarkdownEditorView, type MarkdownEditorViewProps} from './MarkdownEditorView';
import {MarkdownEditorProvider, useMarkdownEditorContext} from './context';
import {full} from './toolbars/presets';
import type {MarkdownEditorInstance, MarkdownEditorOptions} from './types';
import {useMarkdownEditor} from './useMarkdownEditor';

type HarnessProps = {
    options: MarkdownEditorOptions;
    mobile?: boolean;
    deps?: DependencyList;
    visible?: boolean;
    view?: Partial<MarkdownEditorViewProps>;
};

describe('MarkdownEditorView', () => {
    let root: Root;
    let container: HTMLDivElement;
    let testEditor: MarkdownEditorInstance;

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
        configure({lang: 'en'});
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
            return <span>explicit preview</span>;
        }

        function Owner() {
            outer = useMarkdownEditor({});
            const editor = useMarkdownEditor({
                initial: {mode: 'markup'},
                markupConfig: {renderPreview: () => <Preview />},
            });
            editor.changePreviewVisible(true);
            return (
                <MarkdownEditorProvider value={outer}>
                    <MarkdownEditorView
                        editor={editor}
                        ref={ref}
                        stickyToolbar={false}
                        settings={false}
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

        expect(container.textContent).toBe('explicit preview');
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

    it('should update CodeMirror phrases and keep application phrase overrides', async () => {
        const createPlugin = vi.fn(() => ({}));
        const options: MarkdownEditorOptions = {
            initial: {mode: 'markup', toolbarVisible: false, markup: 'Draft'},
            markupConfig: {
                extensions: [
                    ViewPlugin.define(createPlugin),
                    EditorState.phrases.of({Find: 'Custom search'}),
                ],
                autocompletion: {override: [() => ({from: 0, options: [{label: 'Draft'}]})]},
            },
        };
        const toaster = new Toaster();
        const renderLanguage = (lang: 'ru' | 'en') =>
            act(() =>
                root.render(
                    <ToasterProvider toaster={toaster}>
                        <ThemeProvider>
                            <LangProvider lang={lang}>
                                <Harness options={options} />
                            </LangProvider>
                        </ThemeProvider>
                    </ToasterProvider>,
                ),
            );

        renderLanguage('en');
        expect(createPlugin).toHaveBeenCalledTimes(1);
        renderLanguage('ru');
        expect(createPlugin).toHaveBeenCalledTimes(1);
        const cm = EditorView.findFromDOM(getContent());
        assert(cm);
        act(() => {
            startCompletion(cm);
        });
        await vi.waitFor(() => {
            expect(cm.dom.querySelector('[role="listbox"]')?.getAttribute('aria-label')).toBe(
                'Варианты автодополнения',
            );
        });
        expect(cm.state.phrase('replaced match on line $', 7)).toBe(
            'Заменено совпадение в строке 7',
        );
        expect(cm.state.phrase('Find')).toBe('Custom search');

        renderLanguage('en');
        expect(EditorView.findFromDOM(getContent())).toBe(cm);
        expect(cm.state.phrase('Completions')).toBe('Completions');
        expect(cm.state.doc.toString()).toBe('Draft');
    });

    it('should cancel a pending completion without restarting it on language change', async () => {
        vi.useFakeTimers();
        const {promise, resolve} = Promise.withResolvers<CompletionResult>();
        const source = vi.fn(() => promise);
        renderEditor({
            options: {
                initial: {mode: 'markup', toolbarVisible: false},
                markupConfig: {autocompletion: {override: [source]}},
            },
        });
        const cm = EditorView.findFromDOM(getContent());
        assert(cm);
        act(() => {
            startCompletion(cm);
        });
        await vi.advanceTimersByTimeAsync(100);
        expect(source).toHaveBeenCalledTimes(1);
        act(() => configure({lang: 'ru'}));
        expect(cm.state.phrase('Find')).toBe('Найти');
        expect(completionStatus(cm.state)).toBeNull();
        resolve({from: 0, options: [{label: 'stale'}]});
        await vi.advanceTimersByTimeAsync(200);
        expect(source).toHaveBeenCalledTimes(1);
        expect(completionStatus(cm.state)).toBeNull();
    });

    it('should keep search and replace expanded on language change', async () => {
        vi.useFakeTimers();
        document.body.appendChild(container);
        renderEditor({
            options: {initial: {mode: 'markup', toolbarVisible: false}},
            view: {settingsVisible: true},
        });
        await act(async () => pressShortcut('f', 'KeyF'));
        const expand = document.querySelector<HTMLElement>('[data-qa="g-md-search-expand-btn"]');
        assert(expand);
        await act(async () => expand.click());
        const replacement = document.querySelector('[data-qa="g-md-search-replace-input"]');
        assert(replacement);
        const replaceButton = document.querySelector('[data-qa="g-md-search-replace-btn"]');
        expect(replaceButton?.textContent).toBe('Replace');
        act(() => configure({lang: 'ru'}));
        expect(replaceButton?.textContent).toBe('Заменить');
        expect(EditorView.findFromDOM(getContent())?.state.phrase('Find')).toBe('Найти');
        expect(document.querySelector('[data-qa="g-md-search-replace-input"]')).toBe(replacement);
    });

    it('should read mobile mode from the provider when creating an editor', () => {
        configure({lang: 'en'});
        const extensions = vi.fn();
        const extensionOptions = {emoji: {defs: {custom: '⭐'}}};
        const options: MarkdownEditorOptions = {
            initial: {toolbarVisible: false},
            wysiwygConfig: {extensions, extensionOptions},
        };
        const placeholder = () => container.querySelector('.g-md-placeholder__text')?.textContent;

        renderEditor({options, mobile: true, deps: [1]});
        const first = testEditor;
        expect(placeholder()).toBe('Enter your text');
        expect(extensions.mock.lastCall?.[1]).toEqual({
            ...extensionOptions,
            mobile: true,
        });

        renderEditor({options, mobile: false, deps: [1]});
        expect(testEditor).toBe(first);
        expect(placeholder()).toBe('Enter your text');

        renderEditor({options, mobile: false, deps: [2]});
        expect(placeholder()).toBe("Enter your text or type '/' to open the list of commands");
        expect(extensions.mock.lastCall?.[1]).toEqual({
            ...extensionOptions,
            mobile: false,
        });
    });

    it('should update the toolbar and open settings when mobile mode changes', async () => {
        document.body.appendChild(container);
        const props: HarnessProps = {options: {initial: {mode: 'markup'}}, view: {settings: true}};
        renderEditor(props);
        const toolbar = container.querySelector('.g-md-toolbar');
        const first = testEditor;
        const settings = container.querySelector<HTMLButtonElement>(
            '[data-qa="g-md-settings-button"]',
        );
        await act(async () => settings?.click());
        const menu = document.querySelector('[data-qa="g-md-settings-content"]');
        assert(toolbar && menu);
        const help = () => menu.querySelector('.g-md-settings-content__mode-help');
        expect(help()).not.toBeNull();
        expect(toolbar.className).toContain('g-md-toolbar_display_shrink');

        renderEditor({...props, mobile: true});
        expect(testEditor).toBe(first);
        expect(menu.isConnected).toBe(true);
        expect(help()).toBeNull();
        expect(toolbar.className).toContain('g-md-toolbar_display_scroll');

        renderEditor(props);
        expect(help()).not.toBeNull();
        expect(toolbar.className).toContain('g-md-toolbar_display_shrink');
    });

    it('should hide only the preview tooltip on mobile when the toolbar is hidden', async () => {
        document.body.appendChild(container);
        const options: MarkdownEditorOptions = {
            initial: {mode: 'markup', toolbarVisible: false},
            markupConfig: {renderPreview: () => null},
        };
        renderEditor({options});
        const button = container.querySelector<HTMLButtonElement>(
            '[data-qa="g-md-markup-preview-button"]',
        );
        await act(async () => button?.focus());
        expect(document.querySelector('.g-action-tooltip')).not.toBeNull();

        renderEditor({options, mobile: true});
        expect(document.querySelector('.g-action-tooltip')).toBeNull();
        await act(async () => button?.click());
        expect(testEditor.previewVisible).toBe(true);
        renderEditor({options});
        expect(testEditor.previewVisible).toBe(true);
    });

    it('should pass desktop mode to extensions without explicit extension options', () => {
        const extensions = vi.fn();
        renderEditor({options: {wysiwygConfig: {extensions}}});
        expect(extensions.mock.lastCall?.[1]).toEqual({mobile: false});
    });

    it('should use a markup placeholder registered in UIKit', () => {
        addLanguageKeysets('de', {'g-md-bundle': {markup_placeholder: 'Markdown eingeben'}});
        configure({lang: 'de'});

        renderEditor({options: {initial: {mode: 'markup', toolbarVisible: false}}});

        expect(container.querySelector('.cm-placeholder')?.textContent).toBe('Markdown eingeben');
    });

    it('should translate the split preview label using the provider language', () => {
        configure({lang: 'en'});
        const options: MarkdownEditorOptions = {
            initial: {mode: 'markup', splitModeEnabled: true, toolbarVisible: false},
            markupConfig: {splitMode: 'vertical', renderPreview: () => null},
        };

        act(() =>
            root.render(
                <ToasterProvider toaster={new Toaster()}>
                    <ThemeProvider>
                        <LangProvider lang="ru">
                            <Harness options={options} />
                        </LangProvider>
                    </ThemeProvider>
                </ToasterProvider>,
            ),
        );

        expect(container.querySelector('.g-md-markup-preview__preview-sign')?.textContent).toBe(
            'Предпросмотр',
        );
    });

    it('should update toolbar and open overflow labels when the application language changes', () => {
        configure({lang: 'en'});
        renderEditor({
            options: {initial: {mode: 'markup'}},
            mobile: true,
            view: {
                settings: true,
                toolbarsPreset: {
                    items: full.items,
                    orders: {
                        [ToolbarName.markupMain]: [['bold']],
                        [ToolbarName.markupHidden]: [['italic']],
                    },
                },
            },
        });
        const bold = container.querySelector('[data-toolbar-item="bold"]');
        const more = container.querySelector<HTMLButtonElement>(
            '[data-qa="g-md-toolbar-more-action"]',
        );
        const settings = container.querySelector('[data-qa="g-md-settings-button"]');
        expect(settings?.getAttribute('aria-label')).toBe('Settings');
        expect(bold?.getAttribute('aria-label')).toBe('Bold');
        expect(more?.getAttribute('aria-label')).toBe('More actions');
        act(() => more?.click());
        const item = document.querySelector('[role="menuitem"][aria-label="Italic"]');
        expect(item?.textContent).toContain('Italic');

        act(() => configure({lang: 'ru'}));
        expect(settings?.getAttribute('aria-label')).toBe('Настройки');
        expect(bold?.getAttribute('aria-label')).toBe('Жирный');
        expect(more?.getAttribute('aria-label')).toBe('Другие действия');
        expect(item?.textContent).toContain('Курсив');
        expect(item?.getAttribute('aria-label')).toBe('Курсив');
    });

    it.each([
        {
            toolbar: 'CodeBlock',
            markup: '```js\n1\n```',
            id: 'code-block-remove',
            en: 'Remove',
            ru: 'Удалить',
        },
        {
            toolbar: 'Note',
            markup: '{% note tip "Title" %}\n\nBody\n\n{% endnote %}',
            id: 'note-type-tip',
            en: 'Tip',
            ru: 'Совет',
        },
    ])(
        'should update the open $toolbar labels when the application language changes',
        async ({markup, id, en, ru}) => {
            document.body.appendChild(container);
            configure({lang: 'en'});
            renderEditor({options: {preset: 'full', initial: {mode: 'wysiwyg', markup}}});
            await act(async () => {
                testEditor.focus();
                testEditor.moveCursor('start');
            });
            const button = document.querySelector(`[data-toolbar-item="${id}"]`);
            expect(button?.getAttribute('aria-label')).toBe(en);
            act(() => configure({lang: 'ru'}));
            expect(button?.getAttribute('aria-label')).toBe(ru);
        },
    );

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
            renderEditor({
                options: {
                    initial: {mode, toolbarVisible: false},
                    handlers: {uploadFile},
                },
                deps: [1],
            });
            const file = new File(['text'], 'test.txt', {type: 'text/plain'});
            await act(async () => {
                const event = new Event('paste', {bubbles: true, cancelable: true});
                Object.defineProperty(event, 'clipboardData', {
                    value: {files: [file], types: ['Files'], getData: () => ''},
                });
                getContent().dispatchEvent(event);
            });
            expect(uploadFile).toHaveBeenCalledWith(file);

            renderEditor({
                options: {initial: {mode, markup: 'new document', toolbarVisible: false}},
                deps: [2],
            });
            const changes: null[] = [];
            testEditor.on('change', (value) => changes.push(value));
            await act(async () => {
                finishUpload({url: 'https://example.com/test.txt'});
                await vi.advanceTimersByTimeAsync(1000);
            });

            expect(testEditor.getValue()).toBe('new document');
            expect(changes).toEqual([]);
        },
    );

    const errorDetails = 'Tokenizer rejected $t{missing-key}\nOriginal details.';
    const englishError = `Unable to parse your markup. Please check for errors. ${errorDetails}`;
    const russianError = `Не удалось разобрать разметку. Проверьте её на ошибки. ${errorDetails}`;

    it.each([
        ['an unrelated extension error', 'ru', false, englishError],
        ['a parser error in English', 'en', true, englishError],
        ['a parser error in Russian', 'ru', true, russianError],
    ] as const)('should recover after %s', async (_name, lang, isParserError, content) => {
        configure({lang});
        vi.useFakeTimers();
        const error = isParserError
            ? new MarkdownEditorError(MarkdownEditorError.CODES.MarkdownParseFailed, englishError, {
                  cause: new Error(errorDetails),
                  details: errorDetails,
              })
            : new Error(englishError);
        const toaster = new Toaster();
        const addToast = vi.spyOn(toaster, 'add');
        const handleError = (event: ErrorEvent) => {
            if (event.error === error) event.preventDefault();
        };
        window.addEventListener('error', handleError);
        onTestFinished(() => window.removeEventListener('error', handleError));
        const errors: unknown[] = [];
        const logger = new Logger();
        logger.on('error', (data) => errors.push(data.error));
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const options: MarkdownEditorOptions = {
            initial: {markup: 'source', toolbarVisible: false},
            logger,
            wysiwygConfig: {
                extensions: () => {
                    throw error;
                },
            },
        };
        renderEditor({options}, toaster);
        const modes: unknown[] = [];
        testEditor.on('change-editor-mode', (value) => modes.push(value));

        await act(async () => {
            await vi.advanceTimersByTimeAsync(1);
        });

        expect(testEditor.currentMode).toBe('markup');
        expect(testEditor.getValue()).toBe('source');
        expect(container.querySelector('.cm-content')?.textContent).toBe('source');
        expect(errors).toContain(error);
        expect(addToast).toHaveBeenCalledWith(expect.objectContaining({content}));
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
                view: {settings: true},
            });
            await act(async () => pressShortcut('f', 'KeyF'));
            expect(document.querySelector('[data-qa="g-md-search-panel"]')).not.toBeNull();

            act(() => testEditor.setEditorMode('wysiwyg', {emit}));

            expect(searchOpen).toBe(!emit);
        },
    );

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
                    markupConfig: {renderPreview: () => <span>Preview</span>},
                },
                view: {enableSubmitInPreview, hidePreviewAfterSubmit: true},
            });
            act(() => testEditor.changePreviewVisible(true));
            const wrapper = container.firstElementChild;
            if (!wrapper) throw new Error('Editor wrapper is missing');
            expect(document.activeElement).toBe(wrapper);
            const submit = vi.fn();
            testEditor.on('submit', submit);

            act(() => pressShortcut('Enter', 'Enter', wrapper));

            expect(submit).toHaveBeenCalledTimes(enableSubmitInPreview ? 1 : 0);
            expect(testEditor.previewVisible).toBe(!enableSubmitInPreview);
        },
    );

    it('should report the toolbar render time to the editor logger', () => {
        const logger = new Logger();
        const onMetrics = vi.fn();
        logger.on('metrics', onMetrics);

        renderEditor({options: {initial: {mode: 'markup'}, logger}});

        expect(onMetrics).toHaveBeenCalledWith({
            component: 'toolbar',
            event: 'render',
            duration: expect.any(Number),
        });
    });

    it('should log each toolbar action once after the view rerenders', () => {
        const logger = new Logger();
        const actions: Logger.ActionData[] = [];
        logger.on('action', (data) => actions.push(data));
        const options: MarkdownEditorOptions = {initial: {mode: 'markup'}, logger};
        const view: Partial<MarkdownEditorViewProps> = {
            toolbarsPreset: {
                items: {
                    'test-action': {
                        view: {
                            title: 'Test action',
                            icon: {data: () => <svg />},
                            qa: 'test-action',
                        },
                        markup: {
                            exec: () => undefined,
                            isActive: () => false,
                            isEnable: () => true,
                        },
                    },
                },
                orders: {[ToolbarName.markupMain]: [['test-action']]},
            },
        };
        renderEditor({options, view, mobile: true});
        renderEditor({options, view: {...view, className: 'updated'}, mobile: true});
        const button = container.querySelector<HTMLButtonElement>('[data-qa="test-action"]');
        expect(button).not.toBeNull();
        act(() => button?.click());

        expect(actions).toEqual([{mode: 'markup', source: 'toolbar', action: 'test-action'}]);
    });

    it.each([
        {source: 'component defaults', qa: undefined, props: undefined, expected: 'default-qa'},
        {source: 'view', qa: 'view-qa', props: undefined, expected: 'view-qa'},
        {source: 'component props', qa: 'view-qa', props: {qa: 'props-qa'}, expected: 'props-qa'},
    ])('should use qa from $source for a custom toolbar component', ({qa, props, expected}) => {
        renderEditor({
            mobile: true,
            options: {initial: {mode: 'markup'}},
            view: {
                toolbarsPreset: {
                    items: {
                        custom: {
                            view: {type: ToolbarDataType.ReactComponent, qa},
                            markup: {
                                width: 32,
                                component: (componentProps) => {
                                    const button = {qa: 'default-qa', ...componentProps};
                                    return <button data-qa={button.qa} />;
                                },
                                props,
                            },
                        },
                    },
                    orders: {[ToolbarName.markupMain]: [['custom']]},
                },
            },
        });

        expect(container.querySelector(`button[data-qa="${expected}"]`)).not.toBeNull();
    });

    it('should open an always active preset list when all its actions are disabled', async () => {
        document.body.appendChild(container);
        renderEditor({
            mobile: true,
            options: {initial: {mode: 'markup'}},
            view: {
                toolbarsPreset: {
                    items: {
                        'test-list': {
                            view: {
                                type: ToolbarDataType.ListButton,
                                title: 'Test list',
                                icon: {data: () => <svg />},
                                qa: 'test-list',
                                alwaysActive: true,
                            },
                        },
                        'test-action': {
                            view: {title: 'Test action', icon: {data: () => <svg />}},
                            markup: {
                                exec: () => undefined,
                                isActive: () => false,
                                isEnable: () => false,
                            },
                        },
                    },
                    orders: {
                        [ToolbarName.markupMain]: [[{id: 'test-list', items: ['test-action']}]],
                    },
                },
            },
        });
        const button = container.querySelector<HTMLButtonElement>('[data-qa="test-list"]');
        expect(button?.disabled).toBe(false);
        await act(async () => button?.click());

        expect(
            document.querySelector('[role="menuitem"][aria-label="Test action"]'),
        ).not.toBeNull();
    });

    it('should update the open text selector when the format or language changes', async () => {
        document.body.appendChild(container);
        renderEditor({
            options: {preset: 'full', initial: {mode: 'wysiwyg', markup: 'Body\n\n# Heading'}},
        });
        const view = testEditor._wysiwygView;
        if (!view) throw new Error('WYSIWYG view is missing');

        const paragraphStart = 1;
        const headingStart = view.state.doc.child(0).nodeSize + 1;
        const select = (from: number) => {
            const {doc, tr} = view.state;
            view.dispatch(tr.setSelection(TextSelection.create(doc, from, from + 2)));
        };
        await act(async () => {
            view.focus();
            select(paragraphStart);
        });
        const selector = document.querySelector(
            '[data-qa="g-md-toolbar-selection"] [data-qa="g-md-toolbar-text-select"]',
        );
        expect(selector?.textContent).toBe('Text');

        await act(async () => select(headingStart));
        expect(selector?.textContent).toBe('Heading 1');

        act(() => configure({lang: 'ru'}));
        expect(selector?.textContent).toBe('Заголовок 1');
    });

    it('should show the final text color after two cursor moves in one render', () => {
        renderEditor({
            mobile: true,
            options: {
                preset: 'full',
                initial: {mode: 'wysiwyg', markup: '{red}(Red)\n\n{blue}(Blue)'},
            },
        });
        const button = container.querySelector('[data-selected-color]');
        expect(button?.getAttribute('data-selected-color')).toBe('red');
        act(() => testEditor.moveCursor('end'));
        expect(button?.getAttribute('data-selected-color')).toBe('blue');

        act(() => {
            testEditor.moveCursor('start');
            testEditor.moveCursor('end');
        });
        expect(button?.getAttribute('data-selected-color')).toBe('blue');
    });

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
                };
                renderEditor({options, mobile, visible: false});
                const on = vi.spyOn(testEditor, 'on');
                renderEditor({options, mobile, view: {settings: ['tab-focus']}});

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

                const button = container.querySelector<HTMLButtonElement>(
                    '[data-qa="g-md-settings-button"]',
                );
                if (!button) throw new Error('Settings button is missing');
                await act(async () => button.click());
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
                    mobile,
                    view: {settings: ['tab-focus'], contenteditableAttributes: attributes},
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
                            settings={false}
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

        it('should show only Tab navigation when settings contains only tab-focus', async () => {
            document.body.appendChild(container);
            renderTabFocusEditor({
                options: {
                    initial: {mode: 'markup', toolbarVisible: false},
                    markupConfig: {splitMode: 'vertical', renderPreview: () => null},
                },
                view: {settings: ['tab-focus']},
            });

            const button = container.querySelector<HTMLButtonElement>(
                '[data-qa="g-md-settings-button"]',
            );
            if (!button) throw new Error('Settings button is missing');
            await act(async () => button.click());

            const settings = document.querySelector('[data-qa="g-md-settings-content"]');
            expect(settings?.textContent).toContain('Tab navigation');
            expect(settings?.querySelectorAll('input[type="checkbox"]')).toHaveLength(1);
            expect(settings?.querySelector('[data-qa^="g-md-settings-mode-"]')).toBeNull();
        });

        it.each(['wysiwyg', 'markup'] as const)(
            'should ignore the Tab mode shortcut in the settings popup for %s mode',
            async (mode) => {
                document.body.appendChild(container);
                renderTabFocusEditor({
                    options: {initial: {mode, toolbarVisible: false}},
                    view: {settings: ['tab-focus']},
                });
                const button = container.querySelector<HTMLButtonElement>(
                    '[data-qa="g-md-settings-button"]',
                );
                if (!button) throw new Error('Settings button is missing');
                await act(async () => button.click());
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
                        mobile,
                        options: {initial: {mode, toolbarVisible: false}},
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

    function getContent() {
        const content = container.querySelector<HTMLElement>('[contenteditable="true"]');
        if (!content) throw new Error('Editor content is missing');
        return content;
    }

    function renderEditor(props: HarnessProps, toaster = new Toaster()) {
        act(() =>
            root.render(
                <ToasterProvider toaster={toaster}>
                    <Provider mobile={props.mobile}>
                        <Harness {...props} />
                    </Provider>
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
                settings={false}
                {...view}
            />
        ) : null;
    }
});
