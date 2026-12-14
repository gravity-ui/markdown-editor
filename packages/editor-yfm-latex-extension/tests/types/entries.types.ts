import type {
    ToolbarItemMarkup,
    ToolbarItemView,
    ToolbarItemWysiwyg,
} from '@gravity-ui/markdown-editor/toolbars';
import type {ExtensionAuto} from '@gravity-ui/markdown-editor/wysiwyg/core';

import * as root from '@gravity-ui/markdown-editor-yfm-latex-extension';
import {LatexSpecsExtension} from '@gravity-ui/markdown-editor-yfm-latex-extension/wysiwyg/specs';
import {
    isLatexMode,
    parseLatexFormulas,
} from '@gravity-ui/markdown-editor-yfm-latex-extension/wysiwyg/utils';

export function shouldProvideTheSpecsExtension() {
    const specs: ExtensionAuto = LatexSpecsExtension;
    return specs;
}

export function shouldProvideToolbarItemsForBothModes() {
    const markup: ToolbarItemMarkup[] = [root.latexInlineItemMarkup, root.latexBlockItemMarkup];
    const wysiwyg: ToolbarItemWysiwyg[] = [root.latexInlineItemWysiwyg, root.latexBlockItemWysiwyg];
    const views: ToolbarItemView[] = [root.latexInlineItemView, root.latexBlockItemView];
    const list: ToolbarItemView<'ListButton'> = root.latexListItemView;
    return {markup, wysiwyg, views, list};
}

export function shouldExposeLatexPasteUtilities(content: string) {
    const mode: boolean = isLatexMode(undefined);
    const formulas: string[] = parseLatexFormulas(content);
    return {mode, formulas};
}
