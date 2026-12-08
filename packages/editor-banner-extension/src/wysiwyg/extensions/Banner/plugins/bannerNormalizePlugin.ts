import {Fragment, type Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {Plugin, type Transaction} from '@gravity-ui/markdown-editor/pm/state.js';
import {
    BaseNode,
    BreakNodeName,
    YfmHeadingAttr,
    imageNodeName,
} from '@gravity-ui/markdown-editor/specs';
import {
    bannerContentTokenName,
    bannerImageTokenName,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

import {bannerNodeName} from '../BannerSpecs/const';
import {bannerContentMarks} from '../const';

const inlineNodes: string[] = [BreakNodeName.HardBreak, BreakNodeName.SoftBreak];

const isContentInline = (node: Node) => node.isText || inlineNodes.includes(node.type.name);
const isFoldingHeading = (node: Node) => typeof node.attrs[YfmHeadingAttr.Folding] === 'boolean';
const paragraph = (node: Node, content?: Fragment | Node[]) =>
    node.type.schema.nodes[BaseNode.Paragraph].create(null, content);

// Outside a banner a part becomes the content it holds, as in Markdown parsing.
const unwrapPart: Record<string, (part: Node) => Fragment> = {
    [bannerTitleTokenName]: (title) =>
        title.childCount ? Fragment.from(paragraph(title, title.content)) : Fragment.empty,
    [bannerContentTokenName]: (content) => content.content,
    [bannerImageTokenName]: (part) => {
        const {src, alt, title} = part.attrs;
        const image = part.type.schema.nodes[imageNodeName];
        return src && image
            ? Fragment.from(paragraph(part, [image.create({src, alt, title})]))
            : Fragment.empty;
    },
};

export const bannerNormalizePlugin = () =>
    new Plugin({
        appendTransaction: (_transactions, oldState, {doc, tr}) => {
            const start = doc.content.findDiffStart(oldState.doc.content);
            if (start === null) return null;
            const end = Math.max(start, doc.content.findDiffEnd(oldState.doc.content)?.a ?? start);
            // The neighbours of the change: a deletion can leave a part next to it outside a banner.
            const from = Math.max(0, start - 1);
            const to = Math.min(doc.content.size, end + 1);
            doc.nodesBetween(from, to, (node, pos) => {
                const unwrap = unwrapPart[node.type.name];
                if (unwrap) {
                    tr.replaceWith(
                        tr.mapping.map(pos),
                        tr.mapping.map(pos + node.nodeSize),
                        unwrap(node),
                    );
                    return false;
                }
                if (node.type.name !== bannerNodeName) return !node.isTextblock;
                const moved: Node[] = [];
                node.forEach((part, offset) => {
                    if (part.type.name === bannerContentTokenName) {
                        normalizeContent(part, pos + 1 + offset, tr, moved);
                    }
                });
                if (moved.length) tr.insert(tr.mapping.map(pos + node.nodeSize), moved);
                return false;
            });
            return tr.docChanged ? tr : null;
        },
    });

// The description at `pos` keeps paragraphs and headings with its formats; folding headings and
// other inline content go to `moved`.
function normalizeContent(content: Node, pos: number, tr: Transaction, moved: Node[]) {
    const inline: Node[] = [];
    content.descendants((child, offset) => {
        const from = tr.mapping.map(pos + 1 + offset);
        const to = tr.mapping.map(pos + 1 + offset + child.nodeSize);
        if (isFoldingHeading(child)) {
            moved.push(child);
            tr.delete(from, to);
            return false;
        }
        if (child.isBlock) return true;
        if (isContentInline(child)) {
            for (const mark of child.marks) {
                if (!bannerContentMarks.includes(mark.type.name))
                    tr.removeMark(from, to, mark.type);
            }
        } else {
            inline.push(child);
            tr.delete(from, to);
        }
        return false;
    });
    if (inline.length) moved.push(paragraph(content, inline));
}
