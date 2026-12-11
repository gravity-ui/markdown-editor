import type {NodeType, Schema} from '@gravity-ui/markdown-editor/pm/model';
import type {ExtensionBuilder, NodeViewConstructor} from '@gravity-ui/markdown-editor/wysiwyg/core';

import {
    MermaidSpecs,
    mermaidNodeType,
} from '@gravity-ui/markdown-editor-yfm-mermaid-extension/wysiwyg/specs';

export function shouldAcceptEmptyOptionsAndRejectNodeView(
    builder: ExtensionBuilder,
    nodeView: () => NodeViewConstructor,
) {
    builder.use(MermaidSpecs, {});
    // @ts-expect-error Register the view with builder.addNodeView().
    builder.use(MermaidSpecs, {nodeView});
}

export function shouldReturnMermaidNodeTypes(schema: Schema) {
    const nodeType: NodeType = mermaidNodeType(schema);
    const specsNodeType: NodeType = MermaidSpecs.nodeType(schema);
    return {nodeType, specsNodeType};
}
