import type {NodeType, Schema} from '@gravity-ui/markdown-editor/pm/model';
import type {ToolbarItemMarkup, ToolbarItemWysiwyg} from '@gravity-ui/markdown-editor/toolbars';

import type * as Root from '@gravity-ui/markdown-editor-yfm-html-block-extension';
import type * as Markup from '@gravity-ui/markdown-editor-yfm-html-block-extension/markup';
import type * as Wysiwyg from '@gravity-ui/markdown-editor-yfm-html-block-extension/wysiwyg';
import type * as Specs from '@gravity-ui/markdown-editor-yfm-html-block-extension/wysiwyg/specs';

export function shouldAcceptTheEditorSchema(specs: typeof Specs, schema: Schema) {
    const node: NodeType = specs.yfmHtmlBlockNodeType(schema);
    const fromSpecs: NodeType = specs.YfmHtmlBlockSpecs.nodeType(schema);
    const fromConsts: NodeType = specs.YfmHtmlBlockConsts.nodeType(schema);
    // @ts-expect-error A node type requires a schema.
    specs.yfmHtmlBlockNodeType();
    return {node, fromSpecs, fromConsts};
}

export function shouldExposeTheToolbarHandlers(
    root: typeof Root,
    markup: typeof Markup,
    wysiwyg: typeof Wysiwyg,
) {
    const fromRootMarkup: ToolbarItemMarkup = root.yfmHtmlBlockItemMarkup;
    const fromRootWysiwyg: ToolbarItemWysiwyg = root.yfmHtmlBlockItemWysiwyg;
    const fromMarkup: ToolbarItemMarkup = markup.yfmHtmlBlockItemMarkup;
    const fromWysiwyg: ToolbarItemWysiwyg = wysiwyg.yfmHtmlBlockItemWysiwyg;
    return {fromRootMarkup, fromRootWysiwyg, fromMarkup, fromWysiwyg};
}
