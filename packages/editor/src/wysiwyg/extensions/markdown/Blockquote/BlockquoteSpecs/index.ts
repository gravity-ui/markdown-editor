import type {Node} from 'prosemirror-model';

import type {ExtensionAuto} from '#core';
import {nodeTypeFactory} from 'src/wysiwyg/utils/schema';

export const blockquoteNodeName = 'blockquote';
export const blockquoteType = nodeTypeFactory(blockquoteNodeName);
export const isBlockqouteNode = (node: Node) => node.type.name === blockquoteNodeName;

export const BlockquoteSpecs: ExtensionAuto = (builder) => {
    builder
        .addNodeSpec(blockquoteNodeName, () => ({
            content: 'block+',
            group: 'block',
            defining: true,
            parseDOM: [{tag: 'blockquote'}],
            toDOM() {
                return ['blockquote', 0];
            },
            selectable: true,
            selectAll: 'node',
        }))
        .addMarkdownTokenParserSpec(blockquoteNodeName, () => ({
            name: blockquoteNodeName,
            type: 'block',
        }))
        .addNodeSerializerSpec(blockquoteNodeName, () => (state, node) => {
            state.wrapBlock('> ', null, node, () => state.renderContent(node));
        });
};
