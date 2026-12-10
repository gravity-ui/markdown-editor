import {
    type MToolbarListButtonData,
    type MToolbarListItemData,
    ToolbarDataType,
    type ToolbarListButtonItemData,
    type WToolbarListButtonData,
    type WToolbarListItemData,
    type WToolbarSingleItemData,
} from '@gravity-ui/markdown-editor';
import type {CodeEditor} from '@gravity-ui/markdown-editor/_/markup/editor.js';

import {i18n} from './i18n';
import {wrapToLatexBlock, wrapToLatexInline} from './markup/commands';
import {latexBlockIcon, latexHint, latexInlineIcon} from './toolbar/items';

export {
    latexBlockItemMarkup,
    latexBlockItemView,
    latexBlockItemWysiwyg,
    latexInlineItemMarkup,
    latexInlineItemView,
    latexInlineItemWysiwyg,
    latexListItemView,
} from './toolbar/items';

export const mLatexInlineItemData: ToolbarListButtonItemData<CodeEditor> = {
    id: 'math_inline',
    title: i18n.bind(null, 'math_inline'),
    icon: latexInlineIcon,
    exec: (e) => wrapToLatexInline(e.cm),
    isActive: () => false,
    isEnable: () => true,
};

export const mLatexBlockItemData: ToolbarListButtonItemData<CodeEditor> = {
    id: 'math_block',
    title: i18n.bind(null, 'math_block'),
    icon: latexBlockIcon,
    exec: (e) => wrapToLatexBlock(e.cm),
    isActive: () => false,
    isEnable: () => true,
};

export const mLatexListItem: MToolbarListItemData = {
    id: 'math',
    type: ToolbarDataType.ListButton,
    icon: latexInlineIcon,
    withArrow: true,
    title: i18n.bind(null, 'math'),
    data: [mLatexInlineItemData, mLatexBlockItemData],
};

export const mLatexListConfig: MToolbarListButtonData = {
    icon: latexInlineIcon,
    withArrow: true,
    title: i18n.bind(null, 'math'),
    data: [mLatexInlineItemData, mLatexBlockItemData],
};

export const wLatexInlineItemData: WToolbarSingleItemData = {
    id: 'math_inline',
    type: ToolbarDataType.SingleButton,
    title: i18n.bind(null, 'math_inline'),
    icon: latexInlineIcon,
    hint: latexHint,
    exec: (e) => e.actions.addMathInline.run(),
    isActive: (e) => e.actions.addMathInline.isActive(),
    isEnable: (e) => e.actions.addMathInline.isEnable(),
};

export const wLatexBlockItemData: WToolbarSingleItemData = {
    id: 'math_block',
    type: ToolbarDataType.SingleButton,
    title: i18n.bind(null, 'math_block'),
    icon: latexBlockIcon,
    hint: latexHint,
    exec: (e) => e.actions.toMathBlock.run(),
    isActive: (e) => e.actions.toMathBlock.isActive(),
    isEnable: (e) => e.actions.toMathBlock.isEnable(),
};

export const wLatexListItem: WToolbarListItemData = {
    id: 'math',
    type: ToolbarDataType.ListButton,
    icon: latexInlineIcon,
    withArrow: true,
    title: i18n.bind(null, 'math'),
    data: [wLatexInlineItemData, wLatexBlockItemData],
};

export const wLatexListConfig: WToolbarListButtonData = {
    icon: latexInlineIcon,
    withArrow: true,
    title: i18n.bind(null, 'math'),
    data: [wLatexInlineItemData, wLatexBlockItemData],
};
