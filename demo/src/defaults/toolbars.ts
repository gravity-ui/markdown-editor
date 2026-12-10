import type {ToolbarsPreset} from '@gravity-ui/markdown-editor';
import {
    ActionName as Action,
    ToolbarName as Toolbar,
    full,
    yfmHtmlBlockItemView,
    yfmHtmlBlockItemWysiwyg,
} from '@gravity-ui/markdown-editor/toolbars';
import {
    latexBlockItemView,
    latexBlockItemWysiwyg,
    latexInlineItemView,
    latexInlineItemWysiwyg,
} from '@gravity-ui/markdown-editor-latex-extension/configs';
import {
    pageConstructorItemView,
    pageConstructorItemWysiwyg,
} from '@gravity-ui/markdown-editor-page-constructor-extension/configs';
import {toolbarFoldingHeadingItem} from '@gravity-ui/markdown-editor-yfm-folding-heading-extension/wysiwyg';
import {toolbarMermaidItem} from '@gravity-ui/markdown-editor-yfm-mermaid-extension';

const foldingHeading = 'foldingHeading';
const mathBlock = 'mathBlock';
const mathInline = 'mathInline';
const mermaid = 'mermaid';
const pageConstructor = 'pageConstructor';
const [firstGroup, ...otherGroups] = full.orders[Toolbar.wysiwygSelection];

export const playgroundToolbarsPreset: ToolbarsPreset = {
    items: {
        ...full.items,
        [foldingHeading]: toolbarFoldingHeadingItem,
        [mathInline]: {view: latexInlineItemView, wysiwyg: latexInlineItemWysiwyg},
        [mathBlock]: {view: latexBlockItemView, wysiwyg: latexBlockItemWysiwyg},
        [mermaid]: toolbarMermaidItem,
        [pageConstructor]: {view: pageConstructorItemView, wysiwyg: pageConstructorItemWysiwyg},
        [Action.htmlBlock]: {view: yfmHtmlBlockItemView, wysiwyg: yfmHtmlBlockItemWysiwyg},
    },
    orders: {
        ...full.orders,
        [Toolbar.wysiwygSelection]: [[foldingHeading, ...firstGroup], ...otherGroups],
        [Toolbar.wysiwygSlash]: [
            [
                ...full.orders[Toolbar.wysiwygSlash].flat(),
                mathInline,
                mathBlock,
                mermaid,
                pageConstructor,
                Action.htmlBlock,
            ],
        ],
    },
};
