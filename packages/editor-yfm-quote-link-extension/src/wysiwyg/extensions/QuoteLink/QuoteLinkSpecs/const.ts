import type {ValueOf} from '@gravity-ui/markdown-editor/common/utils';
import type {Node, NodeType, Schema} from '@gravity-ui/markdown-editor/pm/model';
import {nodeTypeFactory} from '@gravity-ui/markdown-editor/wysiwyg/utils';

export const quoteLinkNodeName = 'yfm_quote-link';
export const quoteLinkType: (schema: Schema) => NodeType = nodeTypeFactory(quoteLinkNodeName);
export const isQuoteLinkNode = (node: Node) => node.type.name === quoteLinkNodeName;

export const QuoteLinkAttr = {
    Cite: 'cite',
    DataContent: 'data-content',
} as const;

export type QuoteLinkAttr = ValueOf<typeof QuoteLinkAttr>;
