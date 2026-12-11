/**
 * @deprecated This file is deprecated. Use ToolbarsPreset instead.
 */
// for typings from Math
import type {} from '../../extensions/additional/Math';
import {i18n as i18nHint} from '../../i18n/hints';
import {i18n} from '../../i18n/menubar';
import {ToolbarDataType} from '../toolbar/types';
import type {
    WToolbarListButtonData,
    WToolbarListItemData,
    WToolbarSingleItemData,
} from '../toolbar/types';

import {ActionName} from './action-names';
import {icons} from './icons';

/** @deprecated Use wLatexInlineItemData from `@gravity-ui/markdown-editor-latex-extension` */
export const wMathInlineItemData: WToolbarSingleItemData = {
    id: ActionName.math_inline,
    type: ToolbarDataType.SingleButton,
    title: i18n.bind(null, 'math_inline'),
    icon: icons.functionInline,
    hint: () => `${i18nHint.bind(null, 'math_hint')()} ${i18nHint.bind(null, 'math_hint_katex')()}`,
    exec: (e) => e.actions.addMathInline.run(),
    isActive: (e) => e.actions.addMathInline.isActive(),
    isEnable: (e) => e.actions.addMathInline.isEnable(),
};
/** @deprecated Use wLatexBlockItemData from `@gravity-ui/markdown-editor-latex-extension` */
export const wMathBlockItemData: WToolbarSingleItemData = {
    id: ActionName.math_block,
    type: ToolbarDataType.SingleButton,
    title: i18n.bind(null, 'math_block'),
    icon: icons.functionBlock,
    hint: () => `${i18nHint.bind(null, 'math_hint')()} ${i18nHint.bind(null, 'math_hint_katex')()}`,
    exec: (e) => e.actions.toMathBlock.run(),
    isActive: (e) => e.actions.toMathBlock.isActive(),
    isEnable: (e) => e.actions.toMathBlock.isEnable(),
};

/** @deprecated Use wLatexListItem from `@gravity-ui/markdown-editor-latex-extension` */
export const wMathListItem: WToolbarListItemData = {
    id: 'math',
    type: ToolbarDataType.ListButton,
    icon: icons.functionInline,
    withArrow: true,
    title: i18n.bind(null, 'math'),
    data: [wMathInlineItemData, wMathBlockItemData],
};

/** @deprecated Use wLatexListConfig from `@gravity-ui/markdown-editor-latex-extension` */
export const wMathListConfig: WToolbarListButtonData = {
    icon: icons.functionInline,
    withArrow: true,
    title: i18n.bind(null, 'math'),
    data: [wMathInlineItemData, wMathBlockItemData],
};
