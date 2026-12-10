import {CurlyBracketsFunction, Function as FunctionIcon} from '@gravity-ui/icons';
import {
    ToolbarDataType,
    type ToolbarItemMarkup,
    type ToolbarItemView,
    type ToolbarItemWysiwyg,
} from '@gravity-ui/markdown-editor';

import {i18n} from '../i18n';
import {wrapToLatexBlock, wrapToLatexInline} from '../markup/commands';

export const latexInlineIcon = {data: FunctionIcon};
export const latexBlockIcon = {data: CurlyBracketsFunction};
export const latexHint = () => `${i18n('math_hint')} ${i18n('math_hint_katex')}`;

export const latexInlineItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: i18n.bind(null, 'math_inline'),
    icon: latexInlineIcon,
    hint: latexHint,
};

export const latexBlockItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: i18n.bind(null, 'math_block'),
    icon: latexBlockIcon,
    hint: latexHint,
};

export const latexListItemView: ToolbarItemView<ToolbarDataType.ListButton> = {
    type: ToolbarDataType.ListButton,
    icon: latexInlineIcon,
    withArrow: true,
    title: i18n.bind(null, 'math'),
};

export const latexInlineItemWysiwyg: ToolbarItemWysiwyg = {
    exec: (e) => e.actions.addMathInline.run(),
    isActive: (e) => e.actions.addMathInline.isActive(),
    isEnable: (e) => e.actions.addMathInline.isEnable(),
};

export const latexBlockItemWysiwyg: ToolbarItemWysiwyg = {
    exec: (e) => e.actions.toMathBlock.run(),
    isActive: (e) => e.actions.toMathBlock.isActive(),
    isEnable: (e) => e.actions.toMathBlock.isEnable(),
};

export const latexInlineItemMarkup: ToolbarItemMarkup = {
    exec: (e) => wrapToLatexInline(e.cm),
    isActive: () => false,
    isEnable: () => true,
};

export const latexBlockItemMarkup: ToolbarItemMarkup = {
    exec: (e) => wrapToLatexBlock(e.cm),
    isActive: () => false,
    isEnable: () => true,
};
