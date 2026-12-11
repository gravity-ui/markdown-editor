import {type Extension, Prec} from '@codemirror/state';
import {type Command, EditorView, type KeyBinding, keymap} from '@codemirror/view';

import type {MarkupString} from 'src/common';
import type {ModeEvents} from 'src/common/editor/events';
import {getTopOffset} from 'src/common/editor/getTopOffset';
import {getTabFocusModeAttributes} from 'src/common/editor/tab-focus-mode-attributes';
import type {ModeCore} from 'src/common/editor/types';
import {emojiDefs} from 'src/common/emoji';
import {Action, formatter} from 'src/common/shortcuts';
import type {TabFocusModeState} from 'src/common/utils/tab-focus-mode';
import {i18n} from 'src/i18n/bundle';
import {getAutocompleteConfig} from 'src/markup/codemirror/autocomplete';
import {createCodemirror} from 'src/markup/codemirror/create';
import {Editor} from 'src/markup/editor';

import type {MarkupCoreOptions} from './types';

/** @internal */
export class MarkupCore implements ModeCore<Editor> {
    #editor?: Editor;
    readonly #options: MarkupCoreOptions;
    readonly #events: ModeEvents;
    readonly #getInitialMarkup: () => MarkupString;
    readonly #emojiDefs?: Record<string, string>;
    readonly #syncTabFocusMode = () => {
        if (this.#options.tabFocusMode) {
            this.#editor?.cm.setTabFocusMode(this.#options.tabFocusMode.getMode() === 'focus');
        }
    };

    constructor(
        options: MarkupCoreOptions,
        events: ModeEvents,
        getInitialMarkup: () => MarkupString,
    ) {
        this.#options = {
            ...options,
            markupConfig: {...options.markupConfig},
            experimental: {...options.experimental},
            handlers: {...options.handlers},
        };
        this.#events = events;
        this.#getInitialMarkup = getInitialMarkup;
        this.#emojiDefs =
            options.preset === 'full' ? (options.config?.emoji?.defs ?? emojiDefs) : undefined;
    }

    get editor(): Editor | undefined {
        return this.#editor;
    }

    getEditor(): Editor {
        if (!this.#editor) {
            const {
                experimental = {},
                handlers = {},
                markupConfig = {},
                logger,
                renderStorage,
                directiveSyntax,
                tabFocusMode,
            } = this.#options;
            const events = this.#events;
            const preserveEmptyRows = experimental.preserveEmptyRows || false;
            const uploadFile = handlers.uploadFile;
            const parseInsertedUrlAsImage = markupConfig.parseInsertedUrlAsImage;
            const needImageDimensions = Boolean(experimental.needToSetDimensionsForUploadedImages);
            const enableNewImageSizeCalculation = Boolean(
                experimental.enableNewImageSizeCalculation,
            );
            this.#editor = new Editor(
                createCodemirror({
                    doc: this.#getInitialMarkup(),
                    logger: logger.nested({mode: 'markup'}),
                    placeholder: markupConfig.placeholder ?? i18n('markup_placeholder'),
                    onCancel: () => events.emit('cancel', null),
                    onSubmit: () => events.emit('submit', null),
                    onChange: () => events.emit('rerender-toolbar', null),
                    onDocChange: () => events.emit('change', null),
                    onScroll: (event) => events.emit('cm-scroll', {event}),
                    reactRenderer: renderStorage,
                    uploadHandler: uploadFile,
                    parseInsertedUrlAsImage,
                    needImageDimensions,
                    parseHtmlOnPaste: markupConfig.parseHtmlOnPaste,
                    enableNewImageSizeCalculation,
                    extensions: [
                        ...(tabFocusMode ? createMarkupTabFocusMode(tabFocusMode) : []),
                        ...(markupConfig.extensions ?? []),
                    ],
                    disabledExtensions: markupConfig.disabledExtensions,
                    keymaps: markupConfig.keymaps,
                    preserveEmptyRows,
                    yfmLangOptions: {
                        languageData: getAutocompleteConfig({
                            preserveEmptyRows,
                            emojiDefs: this.#emojiDefs,
                        }).concat(markupConfig.languageData || []),
                    },
                    autocompletion: markupConfig.autocompletion,
                    tooltips: markupConfig.tooltips,
                    directiveSyntax,
                    receiver: events,
                    searchPanel: markupConfig.searchPanel,
                    tabFocusModeEnabled: Boolean(tabFocusMode),
                }),
            );
            if (tabFocusMode) {
                this.#syncTabFocusMode();
                tabFocusMode.on('change', this.#syncTabFocusMode);
            }
        }
        return this.#editor;
    }

    moveCursorToLine(line: number): void {
        const view = this.getEditor().cm;
        const isConnected = Boolean(view.dom.parentElement);
        const cmLine = Math.min(Math.max(line + 1, 1), view.state.doc.lines);
        const anchor = view.state.doc.line(cmLine).from;
        view.dispatch({
            scrollIntoView: true,
            selection: {anchor},
            effects: isConnected
                ? [
                      EditorView.scrollIntoView(anchor, {
                          y: 'start',
                          x: 'start',
                          yMargin: getTopOffset(view.dom),
                      }),
                  ]
                : undefined,
        });
    }

    destroy(): void {
        this.#options.tabFocusMode?.off('change', this.#syncTabFocusMode);
        this.#editor?.codemirror.destroy();
        this.#editor = undefined;
    }
}

function createMarkupTabFocusMode(state: TabFocusModeState): Extension[] {
    const toggle: Command = () => {
        state.toggle();
        return true;
    };
    const bindings: KeyBinding[] = [];
    const shortcut = formatter.toCM(Action.ToggleTabFocusMode);
    if (shortcut) {
        bindings.push({key: shortcut, run: toggle, stopPropagation: true});
    }

    return [
        Prec.highest(keymap.of(bindings)),
        Prec.lowest(EditorView.contentAttributes.of(getTabFocusModeAttributes)),
    ];
}
