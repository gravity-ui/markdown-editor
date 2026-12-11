import {LatexNodeName} from '@gravity-ui/markdown-editor-yfm-latex-extension/wysiwyg/specs';

export function shouldExposeLatexNodeNames(): LatexNodeName[] {
    const inline: 'math_inline' = LatexNodeName.Inline;
    const block: 'math_display' = LatexNodeName.Block;
    // @ts-expect-error A paragraph is not a formula.
    const paragraph: LatexNodeName = 'paragraph';
    return [inline, block, paragraph];
}
