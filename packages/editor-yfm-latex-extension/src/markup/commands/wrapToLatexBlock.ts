import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state';
import {wrapToBlock} from '@gravity-ui/markdown-editor/markup/utils';

export const wrapToLatexBlock: StateCommand = wrapToBlock(
    ({lineBreak}) => '$$' + lineBreak,
    ({lineBreak}) => lineBreak + '$$',
);
