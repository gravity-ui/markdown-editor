import {entityIdAttr} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/entity-id.js';
import {nodeTypeFactory} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/schema.js';
import type {NodeType, Schema} from '@gravity-ui/markdown-editor/pm/model.js';

export enum YfmHtmlBlockAttrs {
    // @ts-expect-error error TS18055
    EntityId = entityIdAttr,
    class = 'class',
    frameborder = 'frameborder',
    // MAJOR: remove before next major
    /** @deprecated This is no longer used. Removed in next major version */
    newCreated = 'newCreated',
    srcdoc = 'srcdoc',
    style = 'style',
}

export const yfmHtmlBlockNodeName = 'yfm_html_block';
export const yfmHtmlBlockNodeType: (schema: Schema) => NodeType =
    nodeTypeFactory(yfmHtmlBlockNodeName);

export const YfmHtmlBlockConsts = {
    NodeName: yfmHtmlBlockNodeName,
    NodeAttrs: YfmHtmlBlockAttrs,
    nodeType: yfmHtmlBlockNodeType,
} as const;

export const defaultYfmHtmlBlockEntityId = yfmHtmlBlockNodeName + '#0';
