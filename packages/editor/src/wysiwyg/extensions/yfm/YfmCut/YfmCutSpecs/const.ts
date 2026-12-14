import type {ValueOf} from 'src/common/utils/helpers';
import {nodeTypeFactory} from 'src/wysiwyg/utils/schema';

export const CutNode = {
    Cut: 'yfm_cut',
    CutTitle: 'yfm_cut_title',
    CutContent: 'yfm_cut_content',
} as const;

export type CutNode = ValueOf<typeof CutNode>;

export const CutAttr = {
    Class: 'class',
    Line: 'data-line',
    Markup: 'data-markup',
} as const;

export type CutAttr = ValueOf<typeof CutAttr>;

export const cutType = nodeTypeFactory(CutNode.Cut);
export const cutTitleType = nodeTypeFactory(CutNode.CutTitle);
export const cutContentType = nodeTypeFactory(CutNode.CutContent);

export const YfmCutClassName = {
    Cut: 'yfm-cut',
    Title: 'yfm-cut-title',
    Content: 'yfm-cut-content',
} as const;
