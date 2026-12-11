import {SquareArticle} from '@gravity-ui/icons';
import {ToolbarDataType} from '@gravity-ui/markdown-editor/_/common/toolbar/types.js';
import type {ToolbarItemView} from '@gravity-ui/markdown-editor/toolbars';

import {i18n} from '../../i18n/example/i18n';

export const exampleItemView: ToolbarItemView = {
    type: ToolbarDataType.SingleButton,
    title: i18n.bind(null, 'insert'),
    icon: {data: SquareArticle},
};
