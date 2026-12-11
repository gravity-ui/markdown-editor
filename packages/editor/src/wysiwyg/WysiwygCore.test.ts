import {type EditorState, Plugin} from 'prosemirror-state';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import type {EditorEventMap} from 'src/common/editor/events';
import {Logger} from 'src/common/logger';
import {ReactRenderStorage} from 'src/common/react-renderer';
import {Action, formatter} from 'src/common/shortcuts';
import {DirectiveSyntaxContext} from 'src/common/utils/directive';
import {EventEmitter} from 'src/common/utils/event-emitter';
import {TabFocusModeState} from 'src/common/utils/tab-focus-mode';
import {configure} from 'src/i18n/configure';
import type {Extension} from 'src/wysiwyg/core';
import {ZeroPreset} from 'src/wysiwyg/presets/zero';

import {WysiwygCore} from './WysiwygCore';
import {BundlePreset} from './presets/bundle';

vi.hoisted(() => {
    Object.defineProperty(window.navigator, 'platform', {value: 'MacIntel', configurable: true});
});

describe('WysiwygCore: Tab focus mode attributes', () => {
    const cores = new Set<WysiwygCore>();

    beforeEach(() => {
        configure({lang: 'en'});
    });

    afterEach(() => {
        for (const core of cores) core.destroy();
        cores.clear();
        vi.restoreAllMocks();
        configure({lang: undefined});
    });

    function createCore({
        extensions,
        bundle = true,
    }: {extensions?: Extension; bundle?: boolean} = {}) {
        const renderStorage = new ReactRenderStorage();
        const directiveSyntax = new DirectiveSyntaxContext(undefined);
        const tabFocusMode = new TabFocusModeState();
        const core = new WysiwygCore(
            {
                preset: 'zero',
                logger: new Logger(),
                renderStorage,
                directiveSyntax,
                tabFocusMode,
                wysiwygConfig: {
                    extensions: (builder) => {
                        if (bundle) {
                            builder.use(BundlePreset, {
                                preset: 'zero',
                                reactRenderer: renderStorage,
                                directiveSyntax,
                                tabFocusMode,
                                searchPanel: false,
                            });
                        } else {
                            builder.use(ZeroPreset, {});
                        }
                        if (extensions) builder.use(extensions);
                    },
                },
            },
            new EventEmitter<EditorEventMap>(),
            () => 'Initial content',
        );
        cores.add(core);
        return core;
    }

    it('should apply default attributes when the engine is created without a React view', () => {
        const core = createCore();
        expect(core.editor).toBeUndefined();

        const editor = core.getEditor();
        const shortcut = formatter.toAriaKey(Action.ToggleTabFocusMode);

        expect(editor.dom.getAttribute('aria-description')).toBe(
            `Press ${shortcut} to toggle Tab navigation.`,
        );
        expect(editor.dom.getAttribute('aria-keyshortcuts')).toBe(shortcut);
    });

    it('should use the current language for Tab attributes after the editor is created', () => {
        const editor = createCore().getEditor();
        const shortcut = formatter.toAriaKey(Action.ToggleTabFocusMode);

        expect(editor.dom.getAttribute('aria-description')).toBe(
            `Press ${shortcut} to toggle Tab navigation.`,
        );

        configure({lang: 'ru'});
        editor.view.dispatch(editor.view.state.tr.insertText('!', 1));

        expect(editor.dom.getAttribute('aria-description')).toBe(
            `Нажмите ${shortcut}, чтобы переключить навигацию по Tab.`,
        );
        expect(editor.dom.getAttribute('aria-keyshortcuts')).toBe(shortcut);
    });

    it('should prefer a consumer provider and evaluate it once per update', () => {
        const attributes = vi.fn((state: EditorState) => ({
            'aria-description': state.doc.textContent ? `Content: ${state.doc.textContent}` : '',
            'aria-keyshortcuts': 'Alt+S',
        }));
        const core = createCore({
            extensions: (builder) => {
                builder.addPlugin(() => new Plugin({props: {attributes}}));
            },
        });
        const editor = core.getEditor();

        expect(editor.dom.getAttribute('aria-description')).toBe('Content: Initial content');
        expect(editor.dom.getAttribute('aria-keyshortcuts')).toBe('Alt+S');
        expect(attributes).toHaveBeenCalledTimes(1);

        attributes.mockClear();
        editor.view.dispatch(
            editor.view.state.tr.delete(1, editor.view.state.doc.content.size - 1),
        );

        const shortcut = formatter.toAriaKey(Action.ToggleTabFocusMode);
        expect(editor.dom.getAttribute('aria-description')).toBe(
            `Press ${shortcut} to toggle Tab navigation.`,
        );
        expect(editor.dom.getAttribute('aria-keyshortcuts')).toBe('Alt+S');
        expect(attributes).toHaveBeenCalledTimes(1);
        attributes.mockClear();

        editor.view.dispatch(editor.view.state.tr.insertText('!', 1));

        expect(editor.dom.getAttribute('aria-description')).toBe('Content: !');
        expect(editor.dom.getAttribute('aria-keyshortcuts')).toBe('Alt+S');
        expect(attributes).toHaveBeenCalledTimes(1);
    });

    it('should omit default attributes when no shortcut is available', () => {
        vi.spyOn(formatter, 'toAriaKey').mockReturnValue(undefined);

        const editor = createCore().getEditor();

        expect(editor.dom.hasAttribute('aria-description')).toBe(false);
        expect(editor.dom.hasAttribute('aria-keyshortcuts')).toBe(false);
    });

    it('should omit default attributes when the bundle integration is not configured', () => {
        const editor = createCore({bundle: false}).getEditor();

        expect(editor.dom.hasAttribute('aria-description')).toBe(false);
        expect(editor.dom.hasAttribute('aria-keyshortcuts')).toBe(false);
    });
});
