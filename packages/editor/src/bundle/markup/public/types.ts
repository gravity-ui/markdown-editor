import type {CommonEditor} from 'src/common';
import type {Receiver} from 'src/utils/event-emitter';

import type {MarkdownEditorInstance} from '../../editor-public-types';
import type {EventMap} from '../../events';
import type {
    MarkdownEditorExperimentalOptions,
    MarkdownEditorInitialOptions,
    MarkdownEditorOptions,
} from '../../types';

export interface MarkdownMarkupEditorOptions extends Pick<
    MarkdownEditorOptions,
    'preset' | 'md' | 'handlers' | 'config' | 'logger' | 'mobile' | 'markupConfig'
> {
    /** Initial Markdown and editor settings. Defaults to empty text, toolbar shown, split off and Tab indentation. */
    initial?: Pick<
        MarkdownEditorInitialOptions,
        'markup' | 'toolbarVisible' | 'splitModeEnabled' | 'tabFocusMode'
    >;
    /** Optional markup behavior flags. Unset by default. */
    experimental?: Pick<
        MarkdownEditorExperimentalOptions,
        | 'needToSetDimensionsForUploadedImages'
        | 'enableNewImageSizeCalculation'
        | 'directiveSyntax'
        | 'preserveEmptyRows'
        | 'preserveMarkupFormatting'
        | 'tabFocusMode'
    >;
}

export interface MarkdownMarkupEditorEvents extends Pick<
    EventMap,
    | 'change'
    | 'cancel'
    | 'submit'
    | 'change-toolbar-visibility'
    | 'change-tab-focus-mode'
    | 'change-preview-visible'
    | 'change-split-mode-enabled'
> {
    'toolbar-action': Omit<EventMap['toolbar-action'], 'editorMode'> & {editorMode: 'markup'};
}

export interface MarkdownMarkupEditorInstance
    extends
        Pick<
            MarkdownEditorInstance,
            | keyof CommonEditor
            | 'logger'
            | 'toolbarVisible'
            | 'tabFocusMode'
            | 'setTabFocusMode'
            | 'previewVisible'
            | 'changePreviewVisible'
        >,
        Receiver<MarkdownMarkupEditorEvents> {}
