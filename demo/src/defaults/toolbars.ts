import type {ToolbarsPreset} from '@gravity-ui/markdown-editor';
import {
    ActionName as Action,
    ToolbarName as Toolbar,
    full,
    yfmHtmlBlockItemView,
    yfmHtmlBlockItemWysiwyg,
} from '@gravity-ui/markdown-editor/toolbars';
import {
    pageConstructorItemView,
    pageConstructorItemWysiwyg,
} from '@gravity-ui/markdown-editor-page-constructor-extension/configs';
import {toolbarFoldingHeadingItem} from '@gravity-ui/markdown-editor-yfm-folding-heading-extension/wysiwyg';
import {
    latexBlockItemView,
    latexBlockItemWysiwyg,
    latexInlineItemView,
    latexInlineItemWysiwyg,
} from '@gravity-ui/markdown-editor-yfm-latex-extension/wysiwyg';
import {toolbarMermaidItem} from '@gravity-ui/markdown-editor-yfm-mermaid-extension';

const foldingHeading = 'foldingHeading';
const latexBlock = 'latexBlock';
const latexInline = 'latexInline';
const mermaid = 'mermaid';
const pageConstructor = 'pageConstructor';
const [firstGroup, ...otherGroups] = full.orders[Toolbar.wysiwygSelection];

export const playgroundToolbarsPreset: ToolbarsPreset = {
    items: {
        ...full.items,
        [foldingHeading]: toolbarFoldingHeadingItem,
        [latexInline]: {view: latexInlineItemView, wysiwyg: latexInlineItemWysiwyg},
        [latexBlock]: {view: latexBlockItemView, wysiwyg: latexBlockItemWysiwyg},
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
                latexInline,
                latexBlock,
                mermaid,
                pageConstructor,
                Action.htmlBlock,
            ],
        ],
    },
};
