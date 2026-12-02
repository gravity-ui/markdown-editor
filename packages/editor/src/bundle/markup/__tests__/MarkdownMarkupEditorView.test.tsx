import {type DependencyList, type ReactNode, createRef} from 'react';

import {StateField} from '@codemirror/state';
import {ViewPlugin} from '@codemirror/view';
import {ThemeProvider, Toaster, ToasterProvider} from '@gravity-ui/uikit';
import {createPortal} from 'react-dom';
import {type Root, createRoot} from 'react-dom/client';
import {renderToStaticMarkup} from 'react-dom/server';
import {act} from 'react-dom/test-utils';
import {afterEach, assert, beforeEach, describe, expect, it, onTestFinished, vi} from 'vitest';

import {Logger2, globalLogger} from 'src/logger';
import {ReactRendererFacet} from 'src/markup/codemirror/react-facet';
import {ToolbarName} from 'src/modules/toolbars/constants';
import type {ToolbarsPreset} from 'src/modules/toolbars/types';

import {MarkdownEditorProvider} from '../../context';
import {ToolbarDataType} from '../../toolbar/types';
import type {RenderPreview, RenderPreviewParams} from '../../types';
import {useMarkdownEditor} from '../../useMarkdownEditor';
import {
    MarkdownWysiwygEditorProvider,
    useMarkdownWysiwygEditor,
    useMarkdownWysiwygEditorContext,
} from '../../wysiwyg/public';
import {
    MarkdownMarkupEditorView,
    type MarkdownMarkupEditorViewProps,
} from '../public/MarkdownMarkupEditorView';
import {MarkdownMarkupEditorProvider, useMarkdownMarkupEditorContext} from '../public/context';
import type {MarkdownMarkupEditorInstance, MarkdownMarkupEditorOptions} from '../public/types';
import {useMarkdownMarkupEditor} from '../public/useMarkdownMarkupEditor';

describe('MarkdownMarkupEditorView', () => {
    let root: Root;
    let container: HTMLDivElement;
    let editor: MarkdownMarkupEditorInstance;

    beforeEach(() => {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        vi.useRealTimers();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('should require an instance from props or markup context', () => {
        function LegacyOwner() {
            const legacy = useMarkdownEditor({});
            return (
                <MarkdownEditorProvider value={legacy}>
                    <MarkdownMarkupEditorView stickyToolbar={false} />
                </MarkdownEditorProvider>
            );
        }
        expect(() => renderToStaticMarkup(<LegacyOwner />)).toThrow(
            'an instance of the editor must be passed through the props or context',
        );
    });

    it('should read context without initializing the engine', () => {
        const initialize = vi.fn(() => ({}));
        const values: (MarkdownMarkupEditorInstance | null)[] = [];
        function Reader() {
            values.push(useMarkdownMarkupEditorContext());
            return null;
        }
        function Owner() {
            editor = useMarkdownMarkupEditor({
                markupConfig: {extensions: [ViewPlugin.define(initialize)]},
            });
            return (
                <>
                    <Reader />
                    <MarkdownMarkupEditorProvider value={editor}>
                        <Reader />
                    </MarkdownMarkupEditorProvider>
                </>
            );
        }
        render(<Owner />);
        expect(values).toEqual([null, editor]);
        expect(initialize).not.toHaveBeenCalled();
    });

    it('should mount its context instance with the forwarded ref, class and QA', () => {
        const ref = createRef<HTMLDivElement>();
        function Owner() {
            editor = useMarkdownMarkupEditor({initial: {markup: 'source', toolbarVisible: false}});
            return (
                <MarkdownMarkupEditorProvider value={editor}>
                    <MarkdownMarkupEditorView
                        ref={ref}
                        qa="standalone"
                        className="custom"
                        stickyToolbar={false}
                    />
                </MarkdownMarkupEditorProvider>
            );
        }
        render(<Owner />);
        expect(ref.current?.getAttribute('data-qa')).toBe('standalone');
        expect(ref.current?.classList.contains('custom')).toBe(true);
        expect(input().textContent).toBe('source');
    });

    it('should provide the explicit instance to the toolbar and rendered extensions', () => {
        function Reader({name}: {name: string}) {
            const current = useMarkdownMarkupEditorContext();
            const wysiwyg = useMarkdownWysiwygEditorContext();
            return (
                <button data-wysiwyg={wysiwyg?.getValue()} onClick={() => current?.replace(name)}>
                    {name}
                </button>
            );
        }
        const preset: ToolbarsPreset = {
            items: {
                read: {
                    view: {type: ToolbarDataType.ReactComponent},
                    markup: {component: () => <Reader name="toolbar" />, width: 80},
                },
            },
            orders: {[ToolbarName.markupMain]: [['read']]},
        };
        let outer!: MarkdownMarkupEditorInstance;
        function Owner() {
            const wysiwyg = useMarkdownWysiwygEditor({initial: {markup: 'other document'}});
            outer = useMarkdownMarkupEditor({initial: {markup: 'outer'}});
            editor = useMarkdownMarkupEditor({
                mobile: true,
                markupConfig: {
                    extensions: [
                        ViewPlugin.define((view) => {
                            const item = view.state
                                .facet(ReactRendererFacet)
                                .createItem('reader', () => (
                                    <MarkdownWysiwygEditorProvider value={wysiwyg}>
                                        <Reader name="extension" />
                                    </MarkdownWysiwygEditorProvider>
                                ));
                            return {destroy: () => item.remove()};
                        }),
                    ],
                },
            });
            const view = (
                <MarkdownMarkupEditorProvider value={outer}>
                    <MarkdownMarkupEditorView
                        editor={editor}
                        stickyToolbar={false}
                        toolbarsPreset={preset}
                    />
                </MarkdownMarkupEditorProvider>
            );
            return (
                <MarkdownWysiwygEditorProvider value={wysiwyg}>
                    {view}
                </MarkdownWysiwygEditorProvider>
            );
        }
        render(<Owner />);
        for (const name of ['toolbar', 'extension']) {
            const button = Array.from(container.querySelectorAll('button')).find(
                (element) => element.textContent === name,
            );
            assert(button);
            expect(button.dataset.wysiwyg).toBe(
                name === 'extension' ? 'other document' : undefined,
            );
            act(() => button.click());
            expect(editor.getValue()).toBe(name);
        }
        expect(outer.getValue()).toBe('outer');
    });

    it('should update input attributes on the same editor', () => {
        const options = {initial: {markup: 'original', toolbarVisible: false}};
        renderEditor(options, {contenteditableAttributes: {'aria-label': 'First', lang: 'en'}});
        const original = input();
        const changed = vi.fn();
        editor.on('change', changed);
        expect(original.getAttribute('lang')).toBe('en');
        renderEditor(options, {contenteditableAttributes: {'aria-label': 'Second'}});
        expect(input()).toBe(original);
        expect(original.getAttribute('aria-label')).toBe('Second');
        expect(original.hasAttribute('lang')).toBe(false);
        expect(changed).not.toHaveBeenCalled();
    });

    it('should keep the document and undo history across a view remount', () => {
        const options = {initial: {markup: 'original', toolbarVisible: false}};
        renderEditor(options);
        const original = input();
        act(() => editor.replace('changed'));
        render(<Harness options={options} hidden />);
        expect(original.isConnected).toBe(false);
        renderEditor(options);
        expect(input()).toBe(original);
        expect(input().textContent).toBe('changed');
        shortcut(input(), 'z', 'KeyZ');
        expect(editor.getValue()).toBe('original');
    });

    it.each(['copy', 'legacy'] as const)(
        'should reject a %s instance before initialization',
        (source) => {
            silenceErrors();
            const initialize = vi.fn(() => ({}));
            function Owner() {
                const markupConfig = {extensions: [ViewPlugin.define(initialize)]};
                const legacy = useMarkdownEditor({initial: {mode: 'markup'}, markupConfig});
                const original = useMarkdownMarkupEditor({markupConfig});
                const invalid = source === 'copy' ? {...original} : legacy;
                return <MarkdownMarkupEditorView editor={invalid} stickyToolbar={false} />;
            }
            expect(() => render(<Owner />)).toThrow('Expected a standalone markup editor instance');
            expect(initialize).not.toHaveBeenCalled();
        },
    );

    it('should reject two simultaneous views of one editor', () => {
        silenceErrors();
        function Owner() {
            const original = useMarkdownMarkupEditor({});
            return (
                <>
                    <MarkdownMarkupEditorView editor={original} stickyToolbar={false} />
                    <MarkdownMarkupEditorView editor={original} stickyToolbar={false} />
                </>
            );
        }
        expect(() => render(<Owner />)).toThrow('Only one View can be mounted per editor');
    });

    it('should allow the same instance to mount again after an initialization error', () => {
        silenceErrors();
        let fail = true;
        const failure = StateField.define({
            create() {
                if (fail) throw new Error('invalid configuration');
                return null;
            },
            update: (value) => value,
        });
        render(<Harness options={{markupConfig: {extensions: [failure]}}} hidden />);
        const viewContainer = document.createElement('div');
        const viewRoot = createRoot(viewContainer);
        onTestFinished(() => act(() => viewRoot.unmount()));
        const view = <MarkdownMarkupEditorView editor={editor} stickyToolbar={false} />;
        expect(() => act(() => viewRoot.render(view))).toThrow('invalid configuration');
        fail = false;
        act(() => viewRoot.render(view));
        expect(viewContainer.querySelector('.cm-content')).not.toBeNull();
    });

    it('should restore the same document after replacing a failed toolbar preset', () => {
        silenceErrors();
        const options = {mobile: true, experimental: {tabFocusMode: true}};
        const liveRegion = '[role="status"][aria-live="polite"]';
        const brokenPreset: ToolbarsPreset = {
            items: {
                broken: {
                    view: {type: ToolbarDataType.ReactComponent},
                    markup: {
                        component: () => {
                            throw new Error('toolbar render failed');
                        },
                        width: 80,
                    },
                },
            },
            orders: {[ToolbarName.markupMain]: [['broken']]},
        };
        renderEditor(options);
        const original = editor;
        expect(container.querySelector(liveRegion)?.previousElementSibling).toBe(
            container.querySelector('[data-qa="wrapper"]'),
        );
        act(() => editor.replace('edited **document**'));

        renderEditor(options, {toolbarsPreset: brokenPreset});
        expect(
            container.querySelector('[data-qa="wrapper"] [data-qa="g-md-markup-error"]'),
        ).not.toBeNull();
        act(() => editor.setTabFocusMode('focus'));
        expect(container.querySelector(liveRegion)).toBeNull();

        renderEditor(options);
        expect(container.querySelector('[data-qa="g-md-markup-error"]')).toBeNull();
        expect(editor).toBe(original);
        expect(input().textContent).toBe('edited **document**');
        expect(container.querySelector(liveRegion)?.textContent).toBe('');
        act(() => editor.setTabFocusMode('indent'));
        expect(container.querySelector(liveRegion)?.textContent).toBe('Disabled Tab navigation');
    });

    it('should keep an empty preview open when the renderer returns undefined', () => {
        renderEditor({
            initial: {toolbarVisible: false},
            markupConfig: {renderPreview: () => undefined},
        });
        act(() => editor.changePreviewVisible(true));
        expect(editor.previewVisible).toBe(true);
        expect(
            container.querySelector('.g-md-editor-component__preview-wrapper')?.childNodes,
        ).toHaveLength(0);
    });

    it('should return to editing when fullscreen preview throws and allow reopening it', () => {
        silenceErrors();
        const logger = new Logger2();
        const errors: unknown[] = [];
        logger.on('error', ({error}) => errors.push(error));
        const failure = new Error('preview failed');
        renderEditor({
            logger,
            initial: {markup: 'original', toolbarVisible: false},
            markupConfig: {
                renderPreview: (params) => {
                    if (params.getValue() === 'edited document') throw failure;
                    return textPreview(params);
                },
            },
        });
        const visibility = vi.fn();
        editor.on('change-preview-visible', visibility);
        act(() => editor.replace('edited document'));
        act(() => editor.changePreviewVisible(true));
        expect(errors).toEqual([failure]);
        expect(visibility.mock.calls).toEqual([[{visible: true}], [{visible: false}]]);
        expect(editor.previewVisible).toBe(false);
        expect(input().textContent).toBe('edited document');
        expect(document.activeElement).toBe(input());

        shortcut(input(), 'z', 'KeyZ');
        expect(editor.getValue()).toBe('original');
        act(() => editor.changePreviewVisible(true));
        expect(container.querySelector('output')?.textContent).toBe('original');
    });

    it('should keep external focus when fullscreen preview fails with autofocus', () => {
        silenceErrors();
        let broken = false;
        const options = {
            initial: {toolbarVisible: false},
            markupConfig: {
                renderPreview() {
                    if (broken) throw new Error('preview failed');
                    return <output>Preview</output>;
                },
            },
        };
        const view = {autofocus: true};
        renderEditor(options, view);
        act(() => editor.changePreviewVisible(true));
        const outside = document.createElement('input');
        container.appendChild(outside);
        outside.focus();
        broken = true;
        renderEditor(options, view);
        expect(editor.previewVisible).toBe(false);
        expect(document.activeElement).toBe(outside);
    });

    it('should render preview reopened by a visibility listener after an error', () => {
        silenceErrors();
        let broken = true;
        renderEditor({
            initial: {toolbarVisible: false},
            markupConfig: {
                renderPreview() {
                    if (broken) throw new Error('preview failed');
                    return <output>Recovered</output>;
                },
            },
        });
        editor.on('change-preview-visible', ({visible}) => {
            if (!visible && broken) {
                broken = false;
                editor.changePreviewVisible(true);
            }
        });
        act(() => editor.changePreviewVisible(true));
        expect(container.querySelector('output')?.textContent).toBe('Recovered');
    });

    it('should close the initial split when a preview child throws', () => {
        silenceErrors();
        function BrokenPreview(): never {
            throw new Error('preview child failed');
        }
        const options: MarkdownMarkupEditorOptions = {
            initial: {markup: 'source', toolbarVisible: false, splitModeEnabled: true},
            markupConfig: {splitMode: 'vertical', renderPreview: () => <BrokenPreview />},
        };
        render(<Harness options={options} hidden />);
        const split = vi.fn();
        editor.on('change-split-mode-enabled', split);
        renderEditor(options);
        expect(split.mock.calls).toEqual([[{splitModeEnabled: false}]]);
        expect(input().textContent).toBe('source');
        expect(document.activeElement).toBe(document.body);
    });

    it.each(['outside', 'preview', 'portal'] as const)(
        'should restore focus after a split preview error only when it was inside (focus %s)',
        (focus) => {
            silenceErrors();
            const renderPreview: RenderPreview = ({getValue}) => {
                if (getValue() === 'broken') throw new Error('preview failed');
                const button = <button data-qa="preview-action">Preview action</button>;
                return focus === 'portal' ? createPortal(button, document.body) : button;
            };
            render(
                <>
                    <input data-qa="outside" />
                    <Harness
                        options={{
                            initial: {toolbarVisible: false, splitModeEnabled: true},
                            markupConfig: {splitMode: 'vertical', renderPreview},
                        }}
                    />
                </>,
            );
            const outside = container.querySelector<HTMLInputElement>('[data-qa="outside"]');
            const preview = document.querySelector<HTMLButtonElement>('[data-qa="preview-action"]');
            assert(outside && preview);
            act(() => (focus === 'outside' ? outside : preview).focus());
            act(() => editor.replace('broken'));
            expect(preview.isConnected).toBe(false);
            expect(document.activeElement).toBe(focus === 'outside' ? outside : input());
        },
    );

    it.each(['preview', 'split'] as const)(
        'should pass the live document and Markdown options to %s',
        (mode) => {
            const renderer = vi.fn<RenderPreview>(({getValue}) => <output>{getValue()}</output>);
            renderEditor({
                md: {linkify: true},
                experimental: {directiveSyntax: 'enabled'},
                initial: {
                    markup: 'original',
                    toolbarVisible: false,
                    splitModeEnabled: mode === 'split',
                },
                markupConfig: {splitMode: 'vertical', renderPreview: renderer},
            });
            if (mode === 'preview') act(() => editor.changePreviewVisible(true));
            expect(container.querySelector('output')?.textContent).toBe('original');
            const params = renderer.mock.lastCall?.[0];
            expect(params?.getValue).toBe(editor.getValue);
            expect(params?.mode).toBe(mode);
            expect(params?.md).toEqual({linkify: true});
            expect(params?.directiveSyntax.option).toBe('enabled');
            act(() => editor.replace('updated'));
            expect(params?.getValue()).toBe('updated');
            if (mode === 'split')
                expect(container.querySelector('output')?.textContent).toBe('updated');
        },
    );

    it('should publish submit and cancel once from the source editor', () => {
        renderEditor({initial: {toolbarVisible: false}, markupConfig: {searchPanel: false}});
        const submitted = vi.fn();
        const cancelled = vi.fn();
        editor.on('submit', submitted);
        editor.on('cancel', cancelled);
        shortcut(input(), 'Enter', 'Enter');
        shortcut(input(), 'Escape', 'Escape', {ctrlKey: false});
        expect(submitted.mock.calls).toEqual([[null]]);
        expect(cancelled.mock.calls).toEqual([[null]]);
    });

    it('should submit once from a focused preview and honor updated view props', () => {
        const options = {
            initial: {toolbarVisible: false},
            markupConfig: {renderPreview: textPreview},
        };
        renderEditor(options, {enableSubmitInPreview: false});
        const wrapper = container.querySelector<HTMLElement>('[data-qa="wrapper"]');
        if (!wrapper) throw new Error('Missing editor wrapper');
        const submitted = vi.fn();
        editor.on('submit', submitted);
        shortcut(input(), 'P', 'KeyP', {shiftKey: true});
        expect(editor.previewVisible).toBe(true);
        expect(document.activeElement).toBe(wrapper);
        shortcut(wrapper, 'Enter', 'Enter');
        expect(submitted).not.toHaveBeenCalled();

        renderEditor(options);
        shortcut(wrapper, 'Enter', 'Enter', {ctrlKey: false});
        const button = container.querySelector<HTMLButtonElement>(
            '[data-qa="g-md-markup-preview-button"]',
        );
        if (!button) throw new Error('Missing preview button');
        button.focus();
        shortcut(button, 'Enter', 'Enter');
        expect(submitted).not.toHaveBeenCalled();
        wrapper.focus();
        shortcut(wrapper, 'Enter', 'Enter');
        expect(submitted.mock.calls).toEqual([[null]]);
        expect(editor.previewVisible).toBe(true);
        renderEditor(options, {hidePreviewAfterSubmit: true, autofocus: true});
        shortcut(wrapper, 'Enter', 'Enter');
        expect(submitted.mock.calls).toEqual([[null], [null]]);
        expect(editor.previewVisible).toBe(false);
        expect(editor.hasFocus()).toBe(true);
    });

    it('should change Tab navigation from fullscreen preview and keep the announcement in source', () => {
        renderEditor(
            {
                experimental: {tabFocusMode: true},
                initial: {toolbarVisible: false},
                markupConfig: {renderPreview: textPreview},
            },
            {settingsVisible: ['tab-focus']},
        );
        const announcer = container.querySelector('[role="status"][aria-live="polite"]');
        assert(announcer);
        expect(announcer.textContent).toBe('');
        act(() => editor.changePreviewVisible(true));
        openSettings();
        clickSetting('tab-focus');
        expect(editor.tabFocusMode).toBe('focus');
        expect(announcer.textContent).toBe('Enabled Tab navigation');

        act(() => editor.changePreviewVisible(false));
        expect(announcer.isConnected).toBe(true);
        expect(input().hasAttribute('aria-keyshortcuts')).toBe(true);
    });

    it('should omit Tab controls when the experiment is disabled', () => {
        renderEditor(
            {initial: {toolbarVisible: false}},
            {settingsVisible: ['toolbar', 'tab-focus']},
        );

        openSettings();
        expect(document.querySelector('.g-md-settings-content__toolbar')).not.toBeNull();
        expect(document.querySelector('.g-md-settings-content__tab-focus')).toBeNull();
        expect(container.querySelector('[role="status"][aria-live="polite"]')).toBeNull();
        expect(input().hasAttribute('aria-keyshortcuts')).toBe(false);
    });

    it('should publish split and toolbar settings once with no mode selector', () => {
        renderEditor(
            {mobile: true, markupConfig: {renderPreview: textPreview, splitMode: 'vertical'}},
            {settingsVisible: true},
        );
        const toolbar = vi.fn();
        const split = vi.fn();
        editor.on('change-toolbar-visibility', toolbar);
        editor.on('change-split-mode-enabled', split);
        openSettings();
        expect(document.querySelector('[data-qa="g-md-settings-mode-markup"]')).toBeNull();
        clickSetting('toolbar');
        expect(toolbar.mock.calls).toEqual([[{visible: false}]]);
        openSettings();
        clickSetting('split-mode');
        expect(split.mock.calls).toEqual([[{splitModeEnabled: true}]]);
        expect(container.querySelector('output')).not.toBeNull();
        shortcut(input(), 'P', 'KeyP', {shiftKey: true});
        expect(editor.previewVisible).toBe(false);
    });

    it('should replace fullscreen preview with the source and one split preview', () => {
        renderEditor(
            {
                initial: {toolbarVisible: false},
                markupConfig: {renderPreview: textPreview, splitMode: 'vertical'},
            },
            {settingsVisible: true},
        );
        act(() => editor.changePreviewVisible(true));
        const changes = vi.fn();
        editor.on('change-preview-visible', changes);
        editor.on('change-split-mode-enabled', changes);
        openSettings();
        clickSetting('split-mode');
        expect(editor.previewVisible).toBe(false);
        expect(changes.mock.calls).toEqual([[{visible: false}], [{splitModeEnabled: true}]]);
        expect(input().isConnected).toBe(true);
        expect(container.querySelectorAll('output')).toHaveLength(1);
    });

    it('should insert a separator from the toolbar overflow menu', async () => {
        renderEditor({mobile: true, preset: 'commonmark'});
        expect(container.querySelector('[aria-label="Separator"]')).toBeNull();
        const more = container.querySelector<HTMLButtonElement>(
            '[data-qa="g-md-toolbar-more-action"]',
        );
        assert(more);
        await act(async () => more.click());
        const item = document.querySelector<HTMLElement>(
            '[role="menuitem"][aria-label="Separator"]',
        );
        assert(item);
        act(() => item.click());
        expect(editor.getValue()).toBe('---');
    });

    it('should insert a file uploaded through the toolbar', async () => {
        const uploadFile = vi.fn().mockResolvedValue({url: '/uploads/notes.txt'});
        render(
            <ToasterProvider toaster={new Toaster()}>
                <Harness options={{mobile: true, preset: 'full', handlers: {uploadFile}}} />
            </ToasterProvider>,
        );
        const button = container.querySelector<HTMLButtonElement>('[aria-label="File"]');
        assert(button);
        await act(async () => button.click());
        const picker = document.querySelector<HTMLInputElement>('input[type="file"]');
        assert(picker);
        const file = new File(['notes'], 'notes.txt', {type: 'text/plain'});
        Object.defineProperty(picker, 'files', {value: [file]});
        await act(async () => {
            picker.dispatchEvent(new Event('change', {bubbles: true}));
        });
        expect(uploadFile.mock.calls).toEqual([[file]]);
        expect(editor.getValue()).toBe(
            '{% file src="/uploads/notes.txt" name="notes.txt" type="text/plain" %}',
        );
    });

    it('should keep a pending file paste bound to the original instance', async () => {
        vi.useFakeTimers();
        let finishUpload!: (value: {url: string}) => void;
        const uploadFile = vi.fn(
            () =>
                new Promise<{url: string}>((resolve) => {
                    finishUpload = resolve;
                }),
        );
        render(
            <Harness
                options={{initial: {toolbarVisible: false}, handlers: {uploadFile}}}
                deps={[1]}
            />,
        );
        const file = new File(['text'], 'test.txt', {type: 'text/plain'});
        const paste = new Event('paste', {bubbles: true, cancelable: true});
        Object.defineProperty(paste, 'clipboardData', {
            value: {files: [file], types: ['Files'], getData: () => ''},
        });
        act(() => {
            input().dispatchEvent(paste);
        });
        expect(uploadFile).toHaveBeenCalledWith(file);
        render(
            <Harness
                options={{initial: {markup: 'new document', toolbarVisible: false}}}
                deps={[2]}
            />,
        );
        const changed = vi.fn();
        editor.on('change', changed);
        await act(async () => {
            finishUpload({url: 'https://example.com/test.txt'});
            await vi.advanceTimersByTimeAsync(1000);
        });
        expect(editor.getValue()).toBe('new document');
        expect(changed).not.toHaveBeenCalled();
    });

    it('should log a toolbar action once after replacing its preset', () => {
        const logger = new Logger2();
        const logged = vi.fn();
        const globalActions = vi.fn();
        logger.on('action', logged);
        const original = globalLogger.action;
        globalLogger.setLogger({action: globalActions});
        onTestFinished(() => globalLogger.setLogger({action: original}));
        const options = {mobile: true, logger};
        const preset: ToolbarsPreset = {
            items: {
                add: {
                    view: {title: 'Add', icon: {data: () => <svg />}},
                    markup: {exec: () => undefined, isEnable: () => true, isActive: () => false},
                },
            },
            orders: {[ToolbarName.markupMain]: [['add']]},
        };
        renderEditor(options, {toolbarsPreset: {items: {}, orders: {}}});
        const action = vi.fn();
        editor.on('toolbar-action', action);
        renderEditor(options, {toolbarsPreset: preset});
        const button = container.querySelector<HTMLButtonElement>('[aria-label="Add"]');
        expect(button).not.toBeNull();
        act(() => button?.click());
        expect(action.mock.calls).toEqual([[{editorMode: 'markup', id: 'add', attrs: undefined}]]);
        expect(logged.mock.calls).toEqual([[{mode: 'markup', source: 'toolbar', action: 'add'}]]);
        expect(globalActions.mock.calls).toEqual(logged.mock.calls);
    });

    function Harness({
        options,
        deps,
        view,
        hidden,
    }: {
        options: MarkdownMarkupEditorOptions;
        deps?: DependencyList;
        view?: Partial<MarkdownMarkupEditorViewProps>;
        hidden?: boolean;
    }) {
        editor = useMarkdownMarkupEditor(options, deps);
        return hidden ? null : (
            <MarkdownMarkupEditorView
                editor={editor}
                settingsVisible={false}
                stickyToolbar={false}
                qa="wrapper"
                {...view}
            />
        );
    }
    function renderEditor(
        options: MarkdownMarkupEditorOptions,
        view?: Partial<MarkdownMarkupEditorViewProps>,
    ) {
        render(<Harness options={options} view={view} />);
    }
    function render(node: ReactNode) {
        act(() => root.render(<ThemeProvider>{node}</ThemeProvider>));
    }
    function input() {
        const content = container.querySelector<HTMLElement>('.cm-content');
        if (!content) throw new Error('Missing markup editor input');
        return content;
    }
    function openSettings() {
        const button = container.querySelector<HTMLButtonElement>(
            '[data-qa="g-md-settings-button"]',
        );
        if (!button) throw new Error('Missing settings button');
        act(() => button.click());
    }
    function clickSetting(name: string) {
        const checkbox = document.querySelector<HTMLInputElement>(
            `.g-md-settings-content__${name} input`,
        );
        if (!checkbox) throw new Error(`Missing ${name} setting`);
        act(() => checkbox.click());
    }
});

function textPreview({getValue}: RenderPreviewParams) {
    return <output>{getValue()}</output>;
}

function shortcut(target: HTMLElement, key: string, code: string, options?: KeyboardEventInit) {
    act(() => {
        target.dispatchEvent(
            new KeyboardEvent('keydown', {
                key,
                code,
                ctrlKey: true,
                bubbles: true,
                cancelable: true,
                ...options,
            }),
        );
    });
}

function silenceErrors() {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onError = (event: ErrorEvent) => event.preventDefault();
    window.addEventListener('error', onError);
    onTestFinished(() => window.removeEventListener('error', onError));
}
