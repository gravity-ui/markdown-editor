import {ArrowChevronRight} from '@gravity-ui/icons';
import {toolbarLabel} from '@gravity-ui/markdown-editor/_/common/toolbar/labels.js';
import {ToolbarDataType} from '@gravity-ui/markdown-editor/_/common/toolbar/types.js';
import type {ToolbarItemView} from '@gravity-ui/markdown-editor/toolbars';

import {i18n} from '../../i18n';

export const toggleHeadingFoldingItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    icon: {data: ArrowChevronRight},
    title: toolbarLabel(i18n, 'folding-heading'),
    hint: toolbarLabel(i18n, 'folding-heading__hint'),
};
