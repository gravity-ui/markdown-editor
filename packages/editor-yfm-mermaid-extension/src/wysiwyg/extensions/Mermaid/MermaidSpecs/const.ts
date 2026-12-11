import type {NodeType, Schema} from '@gravity-ui/markdown-editor/pm/model';
import {entityIdAttr, nodeTypeFactory} from '@gravity-ui/markdown-editor/wysiwyg/utils';

export enum MermaidAttrs {
    // @ts-expect-error error TS18055
    EntityId = entityIdAttr,
    content = 'content',
    class = 'class',
    // MAJOR: remove before next major
    /** @deprecated This is no longer used. Removed in next major version */
    newCreated = 'newCreated',
}

export const mermaidNodeName = 'mermaid';
export const mermaidNodeType: (schema: Schema) => NodeType = nodeTypeFactory(mermaidNodeName);

export const MermaidConsts = {
    NodeName: mermaidNodeName,
    NodeAttrs: MermaidAttrs,
    nodeType: mermaidNodeType,
} as const;

export const defaultMermaidEntityId = mermaidNodeName + '#0';
