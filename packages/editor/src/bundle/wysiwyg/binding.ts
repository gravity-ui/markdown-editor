import type {WysiwygEditor} from 'src/core';
import type {SafeEventEmitter} from 'src/utils/event-emitter';

import {StandaloneEditorBinding} from '../shared/StandaloneEditorBinding';
import type {EditorEventMap} from '../shared/events';
import {createWysiwygEditorApi} from '../shared/mode-editor-api';

import type {WysiwygCore} from './WysiwygCore';
import type {WysiwygEditorHost} from './editor-host';
import type {MarkdownWysiwygEditorInstance, MarkdownWysiwygEditorOptions} from './public/types';
import type {WysiwygCoreOptions} from './types';

const bindings = new WeakMap<MarkdownWysiwygEditorInstance, WysiwygEditorBinding>();

/** @internal */
export class WysiwygEditorBinding
    extends StandaloneEditorBinding<WysiwygEditor>
    implements WysiwygEditorHost
{
    readonly api: MarkdownWysiwygEditorInstance;

    constructor(
        options: WysiwygCoreOptions & Pick<MarkdownWysiwygEditorOptions, 'initial'>,
        events: SafeEventEmitter<EditorEventMap>,
        core: WysiwygCore,
    ) {
        super(options, events, core);
        this.api = createWysiwygEditorApi(this, core, events);
        bindings.set(this.api, this);
    }

    get wysiwygEditor() {
        return this.core.getEditor();
    }
    get actions(): WysiwygEditor.Actions {
        return this.wysiwygEditor.actions;
    }

    action<T extends keyof WysiwygEditor.Actions>(name: T): WysiwygEditor.Actions[T] {
        return this.wysiwygEditor.action(name);
    }
}

/** @internal */
export function getWysiwygBinding(api: MarkdownWysiwygEditorInstance): WysiwygEditorBinding {
    const binding = bindings.get(api);
    if (!binding) throw new Error('Expected a standalone WYSIWYG editor instance');
    return binding;
}
