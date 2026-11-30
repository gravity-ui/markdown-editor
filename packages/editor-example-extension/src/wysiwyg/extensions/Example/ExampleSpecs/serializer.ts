import type {SerializerNodeToken} from '@gravity-ui/markdown-editor/core';
import {exampleMarker} from '@gravity-ui/markdown-plugin-example';

export const serializeExample: SerializerNodeToken = (state, node) => {
    state.write(exampleMarker);
    state.ensureNewLine();
    state.closeBlock(node);
    state.renderContent(node);
    state.write(':::');
    state.closeBlock(node);
};
