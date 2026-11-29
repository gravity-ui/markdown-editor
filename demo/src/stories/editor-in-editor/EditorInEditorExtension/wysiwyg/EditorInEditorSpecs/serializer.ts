import type {SerializerNodeToken} from '@gravity-ui/markdown-editor';

import {formatEditorBlock} from '../../grammar';

export const serializer: SerializerNodeToken = (state, node) => {
    state.text(formatEditorBlock(node.attrs.markup), false);
    state.closeBlock(node);
};
