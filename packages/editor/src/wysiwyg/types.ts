import type {MarkdownEditorOptions} from 'src/bundle/types';
import type {ModeCoreOptions} from 'src/common/editor/types';

/** @internal */
export type WysiwygCoreOptions = ModeCoreOptions &
    Pick<MarkdownEditorOptions, 'md' | 'wysiwygConfig' | 'mobile'>;
