import type {ActionStorage, WysiwygEditor} from 'src/core';

import type {EditorHost} from '../shared/editor-host';

/** @internal */
export interface WysiwygEditorHost extends EditorHost, ActionStorage {
    readonly wysiwygEditor: WysiwygEditor;
}
