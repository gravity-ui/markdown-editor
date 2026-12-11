import type {MarkdownEditorOptions} from 'src/bundle/types';
import type {ModeCoreOptions} from 'src/common/editor/types';

/** @internal */
export type MarkupCoreOptions = ModeCoreOptions & Pick<MarkdownEditorOptions, 'markupConfig'>;
