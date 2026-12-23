import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state';
import type {Node, NodeType, Schema} from '@gravity-ui/markdown-editor/pm/model';
import type {ExtensionAuto} from '@gravity-ui/markdown-editor/wysiwyg/core';

import {
    QuoteLink,
    insertBlockquoteLink,
    type toolbarQuoteLinkItem,
} from '@gravity-ui/markdown-editor-yfm-quote-link-extension';
import * as markup from '@gravity-ui/markdown-editor-yfm-quote-link-extension/markup';
import * as wysiwyg from '@gravity-ui/markdown-editor-yfm-quote-link-extension/wysiwyg';
import {
    QuoteLinkAttr,
    QuoteLinkSpecs,
    isQuoteLinkNode,
    quoteLinkType,
} from '@gravity-ui/markdown-editor-yfm-quote-link-extension/wysiwyg/specs';

export function shouldProvideTheEditorExtensions() {
    const root: ExtensionAuto = QuoteLink;
    const mode: ExtensionAuto = wysiwyg.QuoteLink;
    const specs: ExtensionAuto = QuoteLinkSpecs;
    return {root, mode, specs};
}

export function shouldProvideTheMarkupCommand() {
    const root: StateCommand = insertBlockquoteLink;
    const mode: StateCommand = markup.insertBlockquoteLink;
    return {root, mode};
}

export function shouldExposeTheToolbarForEachMode() {
    const rootMarkup: typeof toolbarQuoteLinkItem.markup = markup.toolbarQuoteLinkItem.markup;
    const rootWysiwyg: typeof toolbarQuoteLinkItem.wysiwyg = wysiwyg.toolbarQuoteLinkItem.wysiwyg;
    // @ts-expect-error The markup toolbar only provides markup actions.
    const extraWysiwyg = markup.toolbarQuoteLinkItem.wysiwyg;
    // @ts-expect-error The WYSIWYG toolbar only provides WYSIWYG actions.
    const extraMarkup = wysiwyg.toolbarQuoteLinkItem.markup;
    return {rootMarkup, rootWysiwyg, extraMarkup, extraWysiwyg};
}

export function shouldAcceptEditorNodesAndSchemas(node: Node, schema: Schema) {
    const type: NodeType = quoteLinkType(schema);
    const matches: boolean = isQuoteLinkNode(node);
    return {type, matches};
}

export function shouldExposeTheAttributeNames() {
    const cite: 'cite' = QuoteLinkAttr.Cite;
    const content: QuoteLinkAttr = 'data-content';
    // @ts-expect-error Only attribute values are valid.
    const invalid: QuoteLinkAttr = 'Cite';
    return {cite, content, invalid};
}
