import type {ToolbarActionAttrs} from 'src/common/toolbar/context';

import type {MarkdownEditorMode} from './preset-base-types';

export type ToolbarActionData = {
    editorMode: MarkdownEditorMode;
    id: string;
    attrs?: ToolbarActionAttrs;
};

export interface EventMap {
    change: null;
    cancel: null;
    submit: null;

    'toolbar-action': ToolbarActionData;

    'change-editor-mode': {mode: MarkdownEditorMode};
    'change-toolbar-visibility': {visible: boolean};
    'change-tab-focus-mode': null;
    'change-split-mode-enabled': {splitModeEnabled: boolean};
    'change-preview-visible': {visible: boolean};
}
