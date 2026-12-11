import type {ExtensionBuilder, NodeViewConstructor} from '../../src/core';
import {MermaidSpecs} from '../../src/extensions/additional/Mermaid/MermaidSpecs';

export function shouldAcceptEmptyOptionsAndRejectNodeView(
    builder: ExtensionBuilder,
    nodeView: () => NodeViewConstructor,
) {
    builder.use(MermaidSpecs, {});
    // @ts-expect-error Register the view with builder.addNodeView().
    builder.use(MermaidSpecs, {nodeView});
}
