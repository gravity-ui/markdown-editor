import type {SerializerNodeToken} from '@gravity-ui/markdown-editor/core';
import {exampleMarker} from '@gravity-ui/markdown-plugin-example';

export const serializeExample: SerializerNodeToken = (state, node) => {
    const body = node.textContent.replace(/[\r\n]+/g, ' ');
    state.write(body ? exampleMarker + ' ' + body : exampleMarker);
    state.closeBlock(node);
};
