import type {ProviderProps} from 'react';

import type {CommonEditor} from 'src/common';
import type {Receiver} from 'src/utils/event-emitter';

import type {MarkdownEditorInstance} from '../../editor-public-types';
import type {EventMap} from '../../events';
import type {
    MarkdownEditorExperimentalOptions,
    MarkdownEditorInitialOptions,
    MarkdownEditorOptions,
} from '../../types';

export interface MarkdownWysiwygEditorOptions extends Pick<
    MarkdownEditorOptions,
    'preset' | 'md' | 'handlers' | 'config' | 'logger' | 'mobile' | 'wysiwygConfig'
> {
    /** Initial Markdown and toolbar state. Defaults to empty text and a visible toolbar. */
    initial?: Pick<MarkdownEditorInitialOptions, 'markup' | 'toolbarVisible'>;
    /** Optional WYSIWYG behavior flags. Unset by default. */
    experimental?: Pick<
        MarkdownEditorExperimentalOptions,
        | 'needToSetDimensionsForUploadedImages'
        | 'enableNewImageSizeCalculation'
        | 'directiveSyntax'
        | 'preserveEmptyRows'
        | 'preserveMarkupFormatting'
    >;
}

export interface MarkdownWysiwygEditorEvents extends Pick<
    EventMap,
    'change' | 'cancel' | 'submit' | 'toolbar-action' | 'change-toolbar-visibility'
> {
    'toolbar-action': Omit<EventMap['toolbar-action'], 'editorMode'> & {editorMode: 'wysiwyg'};
}

export interface MarkdownWysiwygEditorInstance
    extends
        Pick<MarkdownEditorInstance, keyof CommonEditor | 'logger' | 'toolbarVisible'>,
        Receiver<MarkdownWysiwygEditorEvents> {}

/** Pass the original hook instance as value, or null. Do not copy it or use a dual-mode instance. */
export type MarkdownWysiwygEditorProviderProps =
    ProviderProps<MarkdownWysiwygEditorInstance | null>;
