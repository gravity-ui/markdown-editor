import {cn} from '@gravity-ui/markdown-editor/_/common/utils/classname.js';
import {nodeTypeFactory} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/schema.js';
import type {NodeType, Schema} from '@gravity-ui/markdown-editor/pm/model.js';

const latexNodeNames = {
    Inline: 'math_inline',
    Block: 'math_display',
} as const;
export {latexNodeNames as LatexNodeName};
export type LatexNodeName = (typeof latexNodeNames)[keyof typeof latexNodeNames];

type NodeTypeFactory = (schema: Schema) => NodeType;

export const LatexNodeType: {Block: NodeTypeFactory; Inline: NodeTypeFactory} = {
    Block: nodeTypeFactory(latexNodeNames.Block),
    Inline: nodeTypeFactory(latexNodeNames.Inline),
};

export const LatexToken = {
    Inline: 'math_inline',
    Block: 'math_block',
} as const;

const inlineClass = cn('latex-inline');

export const CLASSNAMES = {
    Block: cn('latex-block')(),
    Inline: {
        Container: inlineClass(),
        Sharp: inlineClass('sharp'),
        Content: inlineClass('content'),
    },
} as const;
