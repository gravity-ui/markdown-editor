import {nodeTypeFactory} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/schema.js';
import type {Node, NodeType, Schema} from '@gravity-ui/markdown-editor/pm/model.js';

export const quoteLinkNodeName = 'yfm_quote-link';
export const quoteLinkType: (schema: Schema) => NodeType = nodeTypeFactory(quoteLinkNodeName);
export const isQuoteLinkNode = (node: Node) => node.type.name === quoteLinkNodeName;

export enum QuoteLinkAttr {
    Cite = 'cite',
    DataContent = 'data-content',
}
