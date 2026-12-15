import {isNonStructuralTr} from '@gravity-ui/markdown-editor/_/utils/transaction.js';
import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {Plugin, type Transaction} from '@gravity-ui/markdown-editor/pm/state.js';
import {ReplaceStep} from '@gravity-ui/markdown-editor/pm/transform.js';
import {
    BaseNode,
    BreakNodeName,
    YfmHeadingAttr,
    headingNodeName,
} from '@gravity-ui/markdown-editor/specs';
import {
    bannerActionsTokenName,
    bannerContentTokenName,
    bannerImageTokenName,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

import {bannerNodeName} from '../BannerSpecs/const';
import {findParts} from '../parts';

const parts = [
    bannerTitleTokenName,
    bannerContentTokenName,
    bannerImageTokenName,
    bannerActionsTokenName,
];
const blocks: string[] = [BaseNode.Paragraph, headingNodeName];
const breaks: string[] = [BreakNodeName.HardBreak, BreakNodeName.SoftBreak];
const formats = ['strong', 'em', 'ins', 'strike', 'monospace', 'code', 'mark', 'color', 'link'];

export function mayChangeBanner({steps, doc}: Transaction) {
    const [step] = steps;
    if (steps.length !== 1 || !(step instanceof ReplaceStep)) return steps.length > 0;
    const $end = doc.resolve(step.from + step.slice.size);
    return $end.depth !== 1 || !$end.parent.isTextblock || step.from < $end.start();
}

/**
 * An edit in the banner description removes other formats and heading folding and moves other
 * inline content to a paragraph after the banner. A paste puts blocks into the banner: paragraphs
 * and headings join the description, other blocks move after the banner.
 */
export const bannerContentPlugin = () =>
    new Plugin({
        filterTransaction(tr, {doc}) {
            if (isNonStructuralTr(tr) || !mayChangeBanner(tr)) return true;
            const from = doc.content.findDiffStart(tr.doc.content);
            const end = doc.content.findDiffEnd(tr.doc.content);
            if (from === null || !end) return true;

            // Reject the entire drop so the source banner stays in place.
            let after = 0;
            let nested = false;
            tr.doc.nodesBetween(from, Math.max(from, end.b), (node, pos) => {
                if (node.type.name !== bannerNodeName) return;
                if (pos < after) nested = true;
                after = pos + node.nodeSize;
            });
            return !nested;
        },
        appendTransaction(transactions, {doc: oldDoc}, {doc, tr}) {
            if (!transactions.some(mayChangeBanner)) return null;
            const from = oldDoc.content.findDiffStart(doc.content);
            const diffEnd = oldDoc.content.findDiffEnd(doc.content);
            if (from === null || !diffEnd) return null;

            // Unchanged nodes are shared with the old document.
            const old = new Set<Node>();
            oldDoc.nodesBetween(from, Math.max(from, diffEnd.a), (node) => {
                old.add(node);
            });
            let after = 0;
            let description: number | undefined;
            doc.nodesBetween(from, Math.max(from, diffEnd.b), (node, pos, parent) => {
                if (old.has(node)) return false;
                if (node.type.name === bannerNodeName) {
                    after = pos + node.nodeSize;
                    const {
                        content: [first],
                        image,
                    } = findParts(node, pos);
                    description = first && first.pos + first.node.nodeSize - 1;
                    for (const extra of image.slice(1)) {
                        const start = tr.mapping.map(extra.pos);
                        tr.delete(start, start + extra.node.nodeSize);
                        tr.insert(tr.mapping.map(after), extra.node);
                    }
                }
                if (parent?.type.name === bannerActionsTokenName && node.text?.trim()) {
                    tr.delete(tr.mapping.map(pos), tr.mapping.map(pos + node.nodeSize));
                    return false;
                }
                let at = tr.mapping.map(pos);
                if (parent?.type.name === bannerNodeName && !parts.includes(node.type.name)) {
                    const target = blocks.includes(node.type.name) ? description : after;
                    if (target === undefined) return false;
                    tr.delete(at, at + node.nodeSize);
                    at = tr.mapping.map(target);
                    tr.insert(at, node);
                    if (target === after) return false;
                } else if (parent?.type.name !== bannerContentTokenName || pos >= after)
                    return true;
                if (typeof node.attrs[YfmHeadingAttr.Folding] === 'boolean') {
                    tr.setNodeAttribute(at, YfmHeadingAttr.Folding, null);
                }
                const inline: Node[] = [];
                let start = at + 1;
                node.forEach((child) => {
                    const end = start + child.nodeSize;
                    child.marks
                        .filter((mark) => !formats.includes(mark.type.name))
                        .forEach((mark) => tr.removeMark(start, end, mark));
                    if (child.isText || breaks.includes(child.type.name)) start = end;
                    else {
                        tr.delete(start, end);
                        inline.push(child);
                    }
                });
                if (inline.length) {
                    const paragraph = node.type.schema.nodes[BaseNode.Paragraph];
                    tr.insert(tr.mapping.map(after), paragraph.create(null, inline));
                }
                return false;
            });
            return tr.docChanged ? tr : null;
        },
    });
