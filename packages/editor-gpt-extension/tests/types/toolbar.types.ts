import type {ToolbarItemMarkup, ToolbarItemWysiwyg} from '@gravity-ui/markdown-editor/toolbars';

import {toolbarGptItem} from '@gravity-ui/markdown-editor-gpt-extension';
import {toolbarGptItem as markupItem} from '@gravity-ui/markdown-editor-gpt-extension/markup';
import {toolbarGptItem as wysiwygItem} from '@gravity-ui/markdown-editor-gpt-extension/wysiwyg';

export function shouldProvideBothToolbarActions() {
    const markup: ToolbarItemMarkup = toolbarGptItem.markup;
    const wysiwyg: ToolbarItemWysiwyg = toolbarGptItem.wysiwyg;
    return {markup, wysiwyg};
}

export function shouldProvideOnlyMarkupActions() {
    const markup: ToolbarItemMarkup = markupItem.markup;
    // @ts-expect-error The markup item only handles markup actions.
    const wysiwyg = markupItem.wysiwyg;
    return {markup, wysiwyg};
}

export function shouldProvideOnlyWysiwygActions() {
    const wysiwyg: ToolbarItemWysiwyg = wysiwygItem.wysiwyg;
    // @ts-expect-error The WYSIWYG item only handles WYSIWYG actions.
    const markup = wysiwygItem.markup;
    return {wysiwyg, markup};
}
