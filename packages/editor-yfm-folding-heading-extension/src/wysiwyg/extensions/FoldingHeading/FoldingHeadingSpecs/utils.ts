import type {SerializerNodeToken} from '@gravity-ui/markdown-editor/wysiwyg/core';

import {FoldingHeadingAttr} from './const';

export const renderFoldingHeadingMarkup: SerializerNodeToken = (state, node) => {
    const folding = node.attrs[FoldingHeadingAttr.Folding];
    const level = node.attrs[FoldingHeadingAttr.Level];

    state.write(state.repeat('#', level) + (typeof folding === 'boolean' ? '+' : '') + ' ');
};
