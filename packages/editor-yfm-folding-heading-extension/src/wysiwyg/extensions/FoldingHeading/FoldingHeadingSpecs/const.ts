import {YfmHeadingAttr} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';

export {headingNodeName} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';

export const FoldingHeadingAttr = {
    Level: YfmHeadingAttr.Level,
    Id: YfmHeadingAttr.Id,
    Folding: 'folded',
} as const;
