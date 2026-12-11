import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state';
import {inlineWrapTo} from '@gravity-ui/markdown-editor/markup/utils';

export const wrapToLatexInline: StateCommand = inlineWrapTo('$');
