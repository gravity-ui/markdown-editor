import type {ToolbarItemWysiwyg} from '@gravity-ui/markdown-editor/toolbars';

export const latexInlineItemWysiwyg: ToolbarItemWysiwyg = {
    exec: (e) => e.actions.addLatexInline.run(),
    isActive: (e) => e.actions.addLatexInline.isActive(),
    isEnable: (e) => e.actions.addLatexInline.isEnable(),
};

export const latexBlockItemWysiwyg: ToolbarItemWysiwyg = {
    exec: (e) => e.actions.toLatexBlock.run(),
    isActive: (e) => e.actions.toLatexBlock.isActive(),
    isEnable: (e) => e.actions.toLatexBlock.isEnable(),
};
