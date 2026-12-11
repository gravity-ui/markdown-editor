import type {ToolbarItemMarkup, ToolbarItemWysiwyg} from '@gravity-ui/markdown-editor/toolbars';
import type {ExtensionAuto} from '@gravity-ui/markdown-editor/wysiwyg/core';

import {
    latexInlineItemMarkup,
    latexInlineItemWysiwyg,
} from '@gravity-ui/markdown-editor-yfm-latex-extension/configs';
import {LatexSpecsExtension} from '@gravity-ui/markdown-editor-yfm-latex-extension/specs';
import {
    isLatexMode,
    parseLatexFormulas,
} from '@gravity-ui/markdown-editor-yfm-latex-extension/wysiwyg/utils';

export function shouldProvideTheSpecsExtension() {
    const specs: ExtensionAuto = LatexSpecsExtension;
    return specs;
}

export function shouldProvideToolbarItemsForBothModes() {
    const markup: ToolbarItemMarkup = latexInlineItemMarkup;
    const wysiwyg: ToolbarItemWysiwyg = latexInlineItemWysiwyg;
    return {markup, wysiwyg};
}

export function shouldExposeLatexPasteUtilities(content: string) {
    const mode: boolean = isLatexMode(undefined);
    const formulas: string[] = parseLatexFormulas(content);
    return {mode, formulas};
}
