import type {Editor} from 'src/markup/editor';
import type {SafeEventEmitter} from 'src/utils/event-emitter';

import {StandaloneEditorBinding} from '../shared/StandaloneEditorBinding';
import type {EditorEventMap} from '../shared/events';
import {createMarkupEditorApi} from '../shared/mode-editor-api';

import type {MarkupCore} from './MarkupCore';
import type {MarkupEditorHost} from './editor-host';
import type {MarkdownMarkupEditorInstance, MarkdownMarkupEditorOptions} from './public/types';
import type {MarkupCoreOptions} from './types';

const bindings = new WeakMap<MarkdownMarkupEditorInstance, MarkupEditorBinding>();

/** @internal */
export class MarkupEditorBinding
    extends StandaloneEditorBinding<Editor>
    implements MarkupEditorHost
{
    readonly api: MarkdownMarkupEditorInstance;
    readonly getValue;
    readonly fileUploadHandler;
    readonly needToSetDimensionsForUploadedImages;
    readonly directiveSyntax;
    readonly mdOptions;
    readonly splitMode;
    readonly renderPreview;
    #previewVisible = false;
    readonly #previewChanges: boolean[] = [];
    #splitModeEnabled: boolean;

    constructor(
        options: MarkupCoreOptions & Pick<MarkdownMarkupEditorOptions, 'md' | 'initial' | 'mobile'>,
        events: SafeEventEmitter<EditorEventMap>,
        core: MarkupCore,
    ) {
        super(options, events, core);
        this.fileUploadHandler = options.handlers?.uploadFile;
        this.needToSetDimensionsForUploadedImages = Boolean(
            options.experimental?.needToSetDimensionsForUploadedImages,
        );
        this.directiveSyntax = options.directiveSyntax;
        this.mdOptions = options.md ?? {};
        this.renderPreview = options.markupConfig?.renderPreview;
        this.splitMode = (this.renderPreview && options.markupConfig?.splitMode) ?? false;
        this.#splitModeEnabled = Boolean(this.splitMode && options.initial?.splitModeEnabled);
        this.api = createMarkupEditorApi(this, core, events);
        this.getValue = this.api.getValue;
        bindings.set(this.api, this);
    }

    get cm() {
        return this.core.getEditor().cm;
    }

    get previewVisible() {
        return this.#previewVisible;
    }

    get splitModeEnabled() {
        return this.#splitModeEnabled;
    }

    changeSplitModeEnabled(options: {splitModeEnabled: boolean}): void {
        if (!this.splitMode || this.#splitModeEnabled === options.splitModeEnabled) return;
        this.#splitModeEnabled = options.splitModeEnabled;
        if (options.splitModeEnabled && this.#previewVisible) this.#setPreviewVisible(false);
        else this.emit('rerender', null);
        this.emit('change-split-mode-enabled', options);
    }

    changePreviewVisible(visible = !this.#previewVisible): void {
        if (!this.renderPreview || this.#splitModeEnabled || this.#previewVisible === visible)
            return;
        this.#setPreviewVisible(visible);
    }

    #setPreviewVisible(visible: boolean): void {
        this.#previewVisible = visible;
        // A listener can change preview again before the next listener runs.
        if (this.#previewChanges.push(visible) > 1) return;
        try {
            for (const change of this.#previewChanges) {
                this.emit('rerender', null);
                this.emit('change-preview-visible', {visible: change});
            }
        } finally {
            this.#previewChanges.length = 0;
        }
    }
}

/** @internal */
export function getMarkupBinding(api: MarkdownMarkupEditorInstance): MarkupEditorBinding {
    const binding = bindings.get(api);
    if (!binding) throw new Error('Expected a standalone markup editor instance');
    return binding;
}
