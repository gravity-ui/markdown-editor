import type {CommonEditor} from 'src/common';
import type {CodeEditor, Editor} from 'src/markup/editor';
import type {DirectiveSyntaxContext} from 'src/utils/directive';
import type {Receiver} from 'src/utils/event-emitter';
import type {FileUploadHandler} from 'src/utils/upload';

import type {EditorHost} from '../shared/editor-host';
import type {EditorEventMap} from '../shared/events';
import type {MarkdownEditorMdOptions, MarkdownEditorSplitMode, RenderPreview} from '../types';

/** @internal */
export interface MarkupEditorHost extends EditorHost, CodeEditor {
    readonly markupEditor: Editor;
    readonly fileUploadHandler?: FileUploadHandler;
    readonly needToSetDimensionsForUploadedImages: boolean;
}

/** @internal */
export interface MarkupPreviewHost
    extends
        CodeEditor,
        Pick<CommonEditor, 'getValue'>,
        Receiver<Pick<EditorEventMap, 'change' | 'cm-scroll'>> {
    readonly splitMode: MarkdownEditorSplitMode;
    readonly renderPreview?: RenderPreview;
    readonly mdOptions: Readonly<MarkdownEditorMdOptions>;
    readonly directiveSyntax: DirectiveSyntaxContext;
}
