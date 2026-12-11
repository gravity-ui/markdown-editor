import {wrapToBlock} from '@gravity-ui/markdown-editor/_/markup/commands/helpers.js';
import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state.js';

export const wrapToLatexBlock: StateCommand = wrapToBlock(
    ({lineBreak}) => '$$' + lineBreak,
    ({lineBreak}) => lineBreak + '$$',
);
