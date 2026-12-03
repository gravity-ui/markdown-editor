import type {Schema} from '@gravity-ui/markdown-editor/pm/model.js';

export const bannerNodeName = 'banner';
export const bannerNodeType = (schema: Schema) => schema.nodes[bannerNodeName];

export const bannerActions = ['undo', 'redo'];

export const bannerContentActions = [
    ...bannerActions,
    'toParagraph',
    'toH1',
    'toH2',
    'toH3',
    'toH4',
    'toH5',
    'toH6',
    'bold',
    'italic',
    'underline',
    'strike',
    'code',
    'mono',
    'colorify',
    'link',
    'addLink',
];
