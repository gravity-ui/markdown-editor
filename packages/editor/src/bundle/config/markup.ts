/**
 * @deprecated This file is deprecated. Use ToolbarsPreset instead.
 */
import {i18n} from '../../i18n/menubar';
import {wrapToMathBlock, wrapToMathInline} from '../../markup/commands';
import type {CodeEditor} from '../../markup/editor';
import {ToolbarDataType} from '../toolbar/types';
import type {
    MToolbarListButtonData,
    MToolbarListItemData,
    ToolbarListButtonItemData,
} from '../toolbar/types';

import {ActionName} from './action-names';
import {icons} from './icons';

const inactive = () => false;
const enable = () => true;

/** @deprecated Use mLatexInlineItemData from `@gravity-ui/markdown-editor-latex-extension` */
export const mMathInlineItemData: ToolbarListButtonItemData<CodeEditor> = {
    id: ActionName.math_inline,
    title: i18n.bind(null, 'math_inline'),
    icon: icons.functionInline,
    exec: (e) => wrapToMathInline(e.cm),
    isActive: inactive,
    isEnable: enable,
};
/** @deprecated Use mLatexBlockItemData from `@gravity-ui/markdown-editor-latex-extension` */
export const mMathBlockItemData: ToolbarListButtonItemData<CodeEditor> = {
    id: ActionName.math_block,
    title: i18n.bind(null, 'math_block'),
    icon: icons.functionBlock,
    exec: (e) => wrapToMathBlock(e.cm),
    isActive: inactive,
    isEnable: enable,
};

/** @deprecated Use mLatexListItem from `@gravity-ui/markdown-editor-latex-extension` */
export const mMathListItem: MToolbarListItemData = {
    id: 'math',
    type: ToolbarDataType.ListButton,
    icon: icons.functionInline,
    withArrow: true,
    title: i18n.bind(null, 'math'),
    data: [mMathInlineItemData, mMathBlockItemData],
};

/** @deprecated Use mLatexListConfig from `@gravity-ui/markdown-editor-latex-extension` */
export const mMathListConfig: MToolbarListButtonData = {
    icon: icons.functionInline,
    withArrow: true,
    title: i18n.bind(null, 'math'),
    data: [mMathInlineItemData, mMathBlockItemData],
};
