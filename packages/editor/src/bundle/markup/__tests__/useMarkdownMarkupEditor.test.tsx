import type {DependencyList} from 'react';

import {StateField} from '@codemirror/state';
import {ViewPlugin} from '@codemirror/view';
import {type Root, createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {Logger2} from 'src/logger';

import type {MarkdownEditorOptions} from '../../types';
import type {MarkdownMarkupEditorInstance, MarkdownMarkupEditorOptions} from '../public/types';
import {useMarkdownMarkupEditor} from '../public/useMarkdownMarkupEditor';

describe('useMarkdownMarkupEditor', () => {
    let root: Root;
    let editor: MarkdownMarkupEditorInstance;

    beforeEach(() => {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        root = createRoot(document.createElement('div'));
    });

    afterEach(() => {
        act(() => root.unmount());
        vi.unstubAllGlobals();
    });

    it('should capture options and initialize only when a document operation needs the engine', () => {
        const initialized: string[] = [];
        render({
            initial: {markup: 'first'},
            markupConfig: {
                extensions: [
                    ViewPlugin.define(() => {
                        initialized.push('markup');
                        return {};
                    }),
                ],
            },
        });
        const first = editor;
        const {getValue} = editor;
        render({initial: {markup: 'second'}});

        expect(initialized).toEqual([]);
        expect(editor).toBe(first);
        expect(editor.getValue).toBe(getValue);
        expect(getValue()).toBe('first');
        expect(initialized).toEqual(['markup']);
    });

    it('should preserve defaults and expose only the standalone document API', () => {
        render({});
        expect(editor.toolbarVisible).toBe(true);
        expect(editor.getValue()).toBe('');
        expect(editor.isEmpty()).toBe(true);
        for (const name of [
            'currentMode',
            'setEditorMode',
            'changeSplitModeEnabled',
            'changeToolbarVisibility',
            'cm',
            'markupEditor',
            'destroy',
            'wysiwygEditor',
            'isActive',
        ]) {
            expect(editor).not.toHaveProperty(name);
        }
    });

    it('should preserve document operations and emit each change once', () => {
        render({initial: {markup: 'middle'}});
        const changes: null[] = [];
        const onChange = (value: null) => changes.push(value);
        expect(editor.on('change', onChange)).toBeUndefined();
        editor.prepend('first');
        editor.append('last');
        expect(editor.getValue()).toBe('first\n\nmiddle\n\nlast');
        expect(changes).toEqual([null, null]);
        expect(editor.off('change', onChange)).toBeUndefined();
        editor.replace('next');
        editor.moveCursor('end');
        editor.insert('-end');
        editor.moveCursor('start');
        editor.insert('start-');
        expect(editor.getValue()).toBe('start-next-end');
        expect(changes).toEqual([null, null]);
        editor.clear();
        expect(editor.getValue()).toBe('');
        expect(editor.isEmpty()).toBe(true);
    });

    it('should ignore Tab focus changes when the experiment is disabled', () => {
        render({initial: {tabFocusMode: 'focus'}});
        const changes = vi.fn();
        editor.on('change-tab-focus-mode', changes);
        editor.setTabFocusMode('focus');

        expect(editor.tabFocusMode).toBe('indent');
        expect(changes).not.toHaveBeenCalled();
    });

    it('should publish the new Tab mode once per change', () => {
        render({experimental: {tabFocusMode: true}, initial: {tabFocusMode: 'focus'}});
        expect(editor.tabFocusMode).toBe('focus');
        const changes = vi.fn(() => editor.tabFocusMode);
        editor.on('change-tab-focus-mode', changes);
        editor.setTabFocusMode('indent');
        editor.setTabFocusMode('indent');
        editor.off('change-tab-focus-mode', changes);
        editor.setTabFocusMode('focus');

        expect(changes.mock.calls).toEqual([[null]]);
        expect(changes).toHaveReturnedWith('indent');
    });

    it('should move to a zero-based source line', () => {
        render({
            initial: {markup: 'first\n\nlast'},
        });
        editor.moveCursor({line: 2});
        editor.insert('new-');
        expect(editor.getValue()).toBe('first\n\nnew-last');
    });

    it('should replace the instance and release the original engine once when dependencies change', () => {
        let destroyed = 0;
        const options: MarkdownMarkupEditorOptions = {
            initial: {markup: 'first', toolbarVisible: false},
            markupConfig: {
                extensions: [
                    ViewPlugin.define(() => ({
                        destroy: () => {
                            destroyed++;
                        },
                    })),
                ],
            },
        };
        render(options, [1]);
        const first = editor;
        expect(editor.getValue()).toBe('first');
        const oldChanges: null[] = [];
        first.on('change', (value) => oldChanges.push(value));
        render({initial: {markup: 'second'}}, [2]);
        expect(editor).not.toBe(first);
        expect(editor.toolbarVisible).toBe(true);
        expect(editor.getValue()).toBe('second');
        expect(destroyed).toBe(1);
        editor.replace('updated');
        expect(oldChanges).toEqual([]);
    });

    it('should ignore switching callbacks and WYSIWYG configuration on wider options', () => {
        const callbacks = vi.fn();
        const options: MarkdownEditorOptions = {
            initial: {mode: 'wysiwyg', markup: 'source'},
            experimental: {
                prepareRawMarkup: () => {
                    callbacks();
                    return 'wrong';
                },
                beforeEditorModeChange: callbacks,
            },
            wysiwygConfig: {extensions: callbacks},
        };
        render(options);
        expect(editor.getValue()).toBe('source');
        editor.insert('text');
        expect(callbacks).not.toHaveBeenCalled();
    });

    it('should report listener errors and keep other subscribers working', () => {
        const logger = new Logger2();
        const errors: unknown[] = [];
        const error = new Error('subscriber failed');
        logger.on('error', (data) => errors.push(data.error));
        render({logger});
        editor.on('change', () => {
            throw error;
        });
        const changes: null[] = [];
        editor.on('change', (value) => changes.push(value));
        editor.replace('text');
        expect(errors).toEqual([error]);
        expect(changes).toEqual([null]);
    });

    it('should propagate lazy initialization errors to the caller', () => {
        const error = new Error('invalid document extension');
        const field = StateField.define({
            create: () => {
                throw error;
            },
            update: (value) => value,
        });
        render({markupConfig: {extensions: [field]}});
        expect(editor.getValue).toThrow(error);
    });

    it('should toggle preview and publish only changes with the new state', () => {
        render({markupConfig: {renderPreview: () => null}});
        const visibility: boolean[][] = [];
        editor.on('change-preview-visible', ({visible}) => {
            visibility.push([visible, editor.previewVisible]);
        });
        expect(editor.previewVisible).toBe(false);
        editor.changePreviewVisible();
        editor.changePreviewVisible(true);
        editor.changePreviewVisible(false);
        editor.changePreviewVisible(false);
        editor.changePreviewVisible(true);
        editor.changePreviewVisible();
        expect(visibility).toEqual([
            [true, true],
            [false, false],
            [true, true],
            [false, false],
        ]);
    });

    it('should notify subscribers in order when a listener toggles preview', () => {
        render({markupConfig: {renderPreview: () => null}});
        const changes: boolean[] = [];
        let visibleAfterToggle: boolean | undefined;
        editor.on('change-preview-visible', ({visible}) => {
            if (visible) {
                editor.changePreviewVisible();
                visibleAfterToggle = editor.previewVisible;
            }
        });
        editor.on('change-preview-visible', ({visible}) => changes.push(visible));

        editor.changePreviewVisible(true);

        expect(visibleAfterToggle).toBe(false);
        expect(changes).toEqual([true, false]);
        expect(editor.previewVisible).toBe(false);
    });

    it.each<MarkdownMarkupEditorOptions>([
        {markupConfig: {splitMode: 'horizontal'}},
        {
            initial: {splitModeEnabled: true},
            markupConfig: {splitMode: 'vertical', renderPreview: () => null},
        },
    ])(
        'should ignore fullscreen preview without a renderer or while split is active',
        (options) => {
            render(options);
            const changed = vi.fn();
            editor.on('change-preview-visible', changed);
            editor.changePreviewVisible();
            editor.changePreviewVisible(true);
            expect(editor.previewVisible).toBe(false);
            expect(changed).not.toHaveBeenCalled();
        },
    );

    function render(options: MarkdownMarkupEditorOptions, deps?: DependencyList) {
        act(() => root.render(<Harness options={options} deps={deps} />));
    }

    function Harness({
        options,
        deps,
    }: {
        options: MarkdownMarkupEditorOptions;
        deps?: DependencyList;
    }) {
        editor = useMarkdownMarkupEditor(options, deps);
        return null;
    }
});
