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
    /** Initial Markdown, toolbar visibility, and Tab mode. Defaults to empty text, a visible toolbar, and indent. */
    initial?: Pick<MarkdownEditorInitialOptions, 'markup' | 'toolbarVisible' | 'tabFocusMode'>;
    /** Optional WYSIWYG behavior flags. Unset by default. */
    experimental?: Pick<
        MarkdownEditorExperimentalOptions,
        | 'needToSetDimensionsForUploadedImages'
        | 'enableNewImageSizeCalculation'
        | 'tabFocusMode'
        | 'directiveSyntax'
        | 'preserveEmptyRows'
        | 'preserveMarkupFormatting'
    >;
}

export interface MarkdownWysiwygEditorEvents extends Pick<
    EventMap,
    'change' | 'cancel' | 'submit' | 'change-toolbar-visibility' | 'change-tab-focus-mode'
> {
    'toolbar-action': Omit<EventMap['toolbar-action'], 'editorMode'> & {editorMode: 'wysiwyg'};
}

export interface MarkdownWysiwygEditorInstance
    extends
        Pick<
            MarkdownEditorInstance,
            keyof CommonEditor | 'logger' | 'toolbarVisible' | 'tabFocusMode' | 'setTabFocusMode'
        >,
        Receiver<MarkdownWysiwygEditorEvents> {}
