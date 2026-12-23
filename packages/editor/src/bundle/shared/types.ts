import type {CommonEditor, MarkupString} from 'src/common';
import type {Logger} from 'src/common/logger';
import type {ReactRenderStorage} from 'src/common/react-renderer';
import type {DirectiveSyntaxContext} from 'src/common/utils/directive';
import type {TabFocusModeState} from 'src/common/utils/tab-focus-mode';

import type {MarkdownEditorOptions, MarkdownEditorPreset} from '../types';

/** @internal */
export interface ModeCore<TEditor extends CommonEditor> {
    readonly editor: TEditor | undefined;
    getEditor(): TEditor;
    moveCursorToLine(line: number): void;
    destroy(): void;
}

/** @internal */
export type ModeCoreOptions = Pick<
    MarkdownEditorOptions,
    'config' | 'experimental' | 'handlers'
> & {
    mobile?: boolean;
    preset: MarkdownEditorPreset;
    logger: Logger.ILogger;
    renderStorage: ReactRenderStorage;
    directiveSyntax: DirectiveSyntaxContext;
    tabFocusMode?: TabFocusModeState;
};

/** @internal */
export type EditorMarkupState = {markup: MarkupString};
