import {inlineWrapTo} from '@gravity-ui/markdown-editor/_/markup/utils/helpers.js';
import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state.js';

export const wrapToLatexInline: StateCommand = inlineWrapTo('$');
