import {CurlyBracketsFunction, Function as FunctionIcon} from '@gravity-ui/icons';
import {ToolbarDataType} from '@gravity-ui/markdown-editor/_/common/toolbar/types.js';
import type {ToolbarItemView} from '@gravity-ui/markdown-editor/toolbars';

import {i18n} from '../../i18n';

const latexHint = () => `${i18n('latex_hint')} ${i18n('latex_hint_katex')}`;

export const latexInlineItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: i18n.bind(null, 'latex_inline'),
    icon: {data: FunctionIcon},
    hint: latexHint,
};

export const latexBlockItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: i18n.bind(null, 'latex_block'),
    icon: {data: CurlyBracketsFunction},
    hint: latexHint,
};

export const latexListItemView: ToolbarItemView<ToolbarDataType.ListButton> = {
    type: ToolbarDataType.ListButton,
    icon: {data: FunctionIcon},
    withArrow: true,
    title: i18n.bind(null, 'latex'),
};
