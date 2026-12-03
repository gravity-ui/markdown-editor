import {isFoldingHeading} from '@gravity-ui/markdown-editor/_/extensions/additional/FoldingHeading/utils.js';
import {
    DataTransferType,
    extractTextContentFromHtml,
} from '@gravity-ui/markdown-editor/_/extensions/behavior/Clipboard/utils.js';
import {tryCatch} from '@gravity-ui/markdown-editor/_/utils/helpers.js';
import type {ExtensionDeps} from '@gravity-ui/markdown-editor/core';
import {
    Fragment,
    type Node,
    type ResolvedPos,
    Slice,
} from '@gravity-ui/markdown-editor/pm/model.js';
import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view.js';
import {BaseNode} from '@gravity-ui/markdown-editor/specs';
import {bannerContentTokenName, bannerTitleTokenName} from '@gravity-ui/markdown-plugin-banner';

import {singleLine} from '../../../utils/directive';
import {buttonNodeName} from '../../Button/ButtonSpecs';
import {bannerNodeName} from '../BannerSpecs/const';

import {buttonRow, contentInline, partNames} from './bannerNormalizePlugin';

type Fit = (slice: Slice, $from: ResolvedPos, $to: ResolvedPos) => Slice;

const toTitle: Fit = (slice, $from) => {
    const text = singleLine(slice.content.textBetween(0, slice.content.size, ' '));
    return text ? new Slice(Fragment.from($from.doc.type.schema.text(text)), 0, 0) : Slice.empty;
};

// Textblocks keep their text as paragraphs; the slice stays open where it was open into a textblock.
const toDescription: Fit = (slice, $from) => {
    const {nodes} = $from.doc.type.schema;
    const blocks: Node[] = [];
    let openStart = 0;
    let openEnd = 0;
    slice.content.descendants((node, pos) => {
        if (!node.isTextblock) return true;
        const content = contentInline(node);
        if (!content.textBetween(0, content.size).trim()) return false;
        const kept =
            nodes[bannerContentTokenName].contentMatch.matchType(node.type) &&
            !isFoldingHeading(node);
        if (!blocks.length) openStart = Number(pos === slice.openStart - 1);
        blocks.push(kept ? node.copy(content) : nodes[BaseNode.Paragraph].create(null, content));
        openEnd = Number(pos + node.nodeSize === slice.content.size - slice.openEnd + 1);
        return false;
    });
    return new Slice(Fragment.from(blocks), openStart, openEnd);
};

const toRow: Fit = (slice) => {
    const buttons: Node[] = [];
    slice.content.descendants((node) => {
        if (node.type.name === buttonNodeName) buttons.push(node);
    });
    return new Slice(Fragment.from(buttons), 0, 0);
};

const toBanner: Fit = (slice, $from, $to) => {
    const rest = $from.parent.content.cut($to.parentOffset);
    let match = $from.parent.contentMatchAt($from.index());
    const parts: Node[] = [];
    slice.content.forEach((node) => {
        const part = node.type.name === BaseNode.Paragraph ? node.copy(buttonRow(node)) : node;
        const next = match.matchType(part.type);
        if (!next?.matchFragment(rest)?.validEnd) return;
        if (part.isTextblock && !part.childCount) return;
        match = next;
        parts.push(part);
    });
    return new Slice(Fragment.from(parts), 0, 0);
};

const withoutParts: Fit = (slice) => {
    const {content, openStart, openEnd} = slice;
    const kept = content.content.filter((node) => !partNames.includes(node.type.name));
    return new Slice(
        Fragment.from(kept),
        kept[0] === content.firstChild ? openStart : 0,
        kept[kept.length - 1] === content.lastChild ? openEnd : 0,
    );
};

const fitAt = ($from: ResolvedPos): Fit | undefined => {
    for (let depth = $from.depth; depth > 0; depth--) {
        const {name} = $from.node(depth).type;
        if (name === bannerTitleTokenName) return toTitle;
        if (name === bannerContentTokenName) return toDescription;
        if (name === bannerNodeName) return depth < $from.depth ? toRow : toBanner;
    }
    return undefined;
};

const fit = (slice: Slice, $from: ResolvedPos, $to: ResolvedPos) => {
    const fitted = (fitAt($from) ?? withoutParts)(slice, $from, $to);
    return fitted.eq(slice) ? null : fitted;
};

// The slice the core clipboard plugin builds from Markdown or plain text.
const parsePasted = (
    data: DataTransfer,
    {markupParser, textParser}: ExtensionDeps,
    target: Fit,
) => {
    const markup = data.getData(DataTransferType.Yfm);
    const html = !markup && data.getData(DataTransferType.Html);
    const text = html
        ? extractTextContentFromHtml(html)
        : markup || data.getData(DataTransferType.Text);
    if (!text) return null;
    // A button directive is parsed only in the button row of a banner.
    const source = markup && target === toRow ? `:::banner\n\n${markup}\n\n:::` : text;
    const parsed = tryCatch(() => (markup ? markupParser : textParser).parse(source));
    if (!parsed.success) return null;
    const {content} = parsed.result;
    const open = Number(Boolean(content.firstChild?.isTextblock));
    return new Slice(content, open, content.childCount === 1 ? open : 0);
};

const paste = (view: EditorView, slice: Slice) => {
    if (slice.size) {
        view.dispatch(
            view.state.tr
                .replaceSelection(slice)
                .scrollIntoView()
                .setMeta('paste', true)
                .setMeta('uiEvent', 'paste'),
        );
    }
    return true;
};

export const bannerPastePlugin = (deps: ExtensionDeps) =>
    new Plugin({
        props: {
            handleDOMEvents: {
                // The clipboard plugin of the core and the paste plugins of blocks such as tables
                // insert their content unchecked.
                paste: (view, event) => {
                    const {$from, $to} = view.state.selection;
                    const target = fitAt($from);
                    if (!event.clipboardData || !target) return false;
                    const slice = parsePasted(event.clipboardData, deps, target);
                    const fitted = slice && fit(slice, $from, $to);
                    if (!fitted) return false;
                    event.preventDefault();
                    return paste(view, fitted);
                },
            },
            handlePaste: (view, _event, slice) => {
                const {$from, $to} = view.state.selection;
                const fitted = fit(slice, $from, $to);
                return fitted ? paste(view, fitted) : false;
            },
        },
    });
