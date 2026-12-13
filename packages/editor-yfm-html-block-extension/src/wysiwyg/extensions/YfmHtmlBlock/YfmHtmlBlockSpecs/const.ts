import type {ValueOf} from '@gravity-ui/markdown-editor/common/utils';
import type {NodeType, Schema} from '@gravity-ui/markdown-editor/pm/model';
import {entityIdAttr, nodeTypeFactory} from '@gravity-ui/markdown-editor/wysiwyg/utils';

export const YfmHtmlBlockAttrs = {
    EntityId: entityIdAttr,
    class: 'class',
    frameborder: 'frameborder',
    // MAJOR: remove before next major
    /** @deprecated This is no longer used. Removed in next major version */
    newCreated: 'newCreated',
    srcdoc: 'srcdoc',
    style: 'style',
} as const;

export type YfmHtmlBlockAttrs = ValueOf<typeof YfmHtmlBlockAttrs>;

export const yfmHtmlBlockNodeName = 'yfm_html_block';
export const yfmHtmlBlockNodeType: (schema: Schema) => NodeType =
    nodeTypeFactory(yfmHtmlBlockNodeName);

export const YfmHtmlBlockConsts = {
    NodeName: yfmHtmlBlockNodeName,
    NodeAttrs: YfmHtmlBlockAttrs,
    nodeType: yfmHtmlBlockNodeType,
} as const;

export const defaultYfmHtmlBlockEntityId = yfmHtmlBlockNodeName + '#0';
