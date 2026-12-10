import {MarkupHelpers} from '@gravity-ui/markdown-editor';

export const wrapToLatexInline = MarkupHelpers.inlineWrapTo('$');
export const wrapToLatexBlock = MarkupHelpers.wrapToBlock(
    ({lineBreak}) => '$$' + lineBreak,
    ({lineBreak}) => lineBreak + '$$',
);
