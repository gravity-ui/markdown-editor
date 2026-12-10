import {MathNode, MathSpecs, mathBType, mathIType} from './wysiwyg/extensions/Math/MathSpecs';

export const LatexSpecsExtension = MathSpecs;
export const LatexNodeName = {
    Block: MathNode.Block,
    Inline: MathNode.Inline,
} as const;
export const LatexNodeType = {
    Block: mathBType,
    Inline: mathIType,
};
