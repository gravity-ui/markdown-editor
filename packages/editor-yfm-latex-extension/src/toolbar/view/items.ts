import {CurlyBracketsFunction, Function as FunctionIcon} from '@gravity-ui/icons';
import {toolbarLabel} from '@gravity-ui/markdown-editor/_/common/toolbar/labels.js';
import {ToolbarDataType} from '@gravity-ui/markdown-editor/_/common/toolbar/types.js';
import type {ToolbarItemView} from '@gravity-ui/markdown-editor/toolbars';

import {i18n} from '../../i18n';

const latexHint = toolbarLabel(i18n, (t) => `${t('latex_hint')} ${t('latex_hint_katex')}`);

export const latexInlineItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'latex_inline'),
    icon: {data: FunctionIcon},
    hint: latexHint,
};

export const latexBlockItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: toolbarLabel(i18n, 'latex_block'),
    icon: {data: CurlyBracketsFunction},
    hint: latexHint,
};

export const latexListItemView: ToolbarItemView<typeof ToolbarDataType.ListButton> = {
    type: ToolbarDataType.ListButton,
    icon: {data: FunctionIcon},
    withArrow: true,
    title: toolbarLabel(i18n, 'latex'),
};
