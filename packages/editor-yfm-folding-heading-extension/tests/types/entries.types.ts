import type {ExtensionAuto, SerializerNodeToken} from '@gravity-ui/markdown-editor/wysiwyg/core';

import {FoldingHeading} from '@gravity-ui/markdown-editor-yfm-folding-heading-extension';
import {
    toolbarFoldingHeadingItem,
    FoldingHeading as wysiwygExtension,
} from '@gravity-ui/markdown-editor-yfm-folding-heading-extension/wysiwyg';
import {
    FoldingHeadingAttr,
    FoldingHeadingSpecs,
    renderFoldingHeadingMarkup,
} from '@gravity-ui/markdown-editor-yfm-folding-heading-extension/wysiwyg/specs';

export function shouldProvideTheExtension() {
    const root: ExtensionAuto = FoldingHeading;
    const wysiwyg: ExtensionAuto = wysiwygExtension;
    return {root, wysiwyg};
}

export function shouldProvideHeadingSpecs() {
    const specs: ExtensionAuto = FoldingHeadingSpecs;
    const renderMarkup: SerializerNodeToken = renderFoldingHeadingMarkup;
    const attribute: 'folded' = FoldingHeadingAttr.Folding;
    return {specs, renderMarkup, attribute};
}

export function shouldKeepTheToolbarWysiwygOnly() {
    // @ts-expect-error The folding action only works in WYSIWYG.
    return toolbarFoldingHeadingItem.markup;
}
