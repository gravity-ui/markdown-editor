import type {ExtensionBuilder, NodeViewConstructor} from '@gravity-ui/markdown-editor/core';

import {MermaidSpecs} from '../../src/wysiwyg/specs';

export function shouldAcceptEmptyOptionsAndRejectNodeView(
    builder: ExtensionBuilder,
    nodeView: () => NodeViewConstructor,
) {
    builder.use(MermaidSpecs, {});
    // @ts-expect-error Register the view with builder.addNodeView().
    builder.use(MermaidSpecs, {nodeView});
}
