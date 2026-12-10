import {Math, type MathOptions} from './wysiwyg/extensions/Math';

export const LatexExtension = Math;
export type LatexExtensionOptions = MathOptions;

export {wrapToLatexBlock, wrapToLatexInline} from './markup/commands';
export {LatexNodeName, LatexNodeType} from './specs';
