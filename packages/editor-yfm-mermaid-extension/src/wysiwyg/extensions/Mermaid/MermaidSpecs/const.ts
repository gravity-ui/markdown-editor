import type {ValueOf} from '@gravity-ui/markdown-editor/common/utils';
import type {NodeType, Schema} from '@gravity-ui/markdown-editor/pm/model';
import {entityIdAttr, nodeTypeFactory} from '@gravity-ui/markdown-editor/wysiwyg/utils';

export const MermaidAttrs = {
    EntityId: entityIdAttr,
    content: 'content',
    class: 'class',
    // MAJOR: remove before next major
    /** @deprecated This is no longer used. Removed in next major version */
    newCreated: 'newCreated',
} as const;

export type MermaidAttrs = ValueOf<typeof MermaidAttrs>;

export const mermaidNodeName = 'mermaid';
export const mermaidNodeType: (schema: Schema) => NodeType = nodeTypeFactory(mermaidNodeName);

export const MermaidConsts = {
    NodeName: mermaidNodeName,
    NodeAttrs: MermaidAttrs,
    nodeType: mermaidNodeType,
} as const;

export const defaultMermaidEntityId = mermaidNodeName + '#0';
