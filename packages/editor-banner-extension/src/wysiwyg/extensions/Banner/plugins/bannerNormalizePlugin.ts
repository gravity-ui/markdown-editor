import {isFoldingHeading} from '@gravity-ui/markdown-editor/_/extensions/additional/FoldingHeading/utils.js';
import {Fragment, type Mark, type Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {BaseNode, BreakNodeName} from '@gravity-ui/markdown-editor/specs';
import {
    bannerButtonLimit,
    bannerContentTokenName,
    bannerParts,
} from '@gravity-ui/markdown-plugin-banner';

import {buttonNodeName} from '../../Button/ButtonSpecs';
import {bannerContentMarks, bannerNodeName} from '../BannerSpecs/const';

const inlineNodes: string[] = [BreakNodeName.HardBreak, BreakNodeName.SoftBreak];
export const partNames = bannerParts.filter((part) => part !== BaseNode.Paragraph);

const isContentInline = (node: Node) => node.isText || inlineNodes.includes(node.type.name);
const isContentMark = (mark: Mark) => bannerContentMarks.includes(mark.type.name);

export const contentInline = (block: Node) => {
    const kept: Node[] = [];
    block.forEach((child) => {
        if (isContentInline(child)) kept.push(child.mark(child.marks.filter(isContentMark)));
    });
    return Fragment.from(kept);
};

// The form the parser gives a button row: its first buttons separated by spaces.
export const buttonRow = (paragraph: Node) =>
    Fragment.from(
        paragraph.content.content
            .filter((child) => child.type.name === buttonNodeName)
            .slice(0, bannerButtonLimit)
            .map((button) => button.mark([]))
            .flatMap((button, idx) => (idx ? [paragraph.type.schema.text(' '), button] : [button])),
    );

export const bannerNormalizePlugin = () =>
    new Plugin({
        appendTransaction: (transactions, _oldState, {doc, tr}) => {
            if (!transactions.some((change) => change.docChanged)) return null;
            doc.descendants((node, pos, parent) => {
                const inBanner = parent?.type.name === bannerNodeName;
                if (!inBanner && partNames.includes(node.type.name)) {
                    tr.delete(tr.mapping.map(pos), tr.mapping.map(pos + node.nodeSize));
                    return false;
                }
                if (inBanner && node.type.name === BaseNode.Paragraph) {
                    const row = buttonRow(node);
                    if (!row.eq(node.content)) {
                        const from = tr.mapping.map(pos + 1);
                        tr.replaceWith(from, tr.mapping.map(pos + 1 + node.content.size), row);
                    }
                    return false;
                }
                if (node.type.name !== bannerContentTokenName) return !node.isTextblock;
                node.descendants((child, offset) => {
                    const from = tr.mapping.map(pos + 1 + offset);
                    const to = tr.mapping.map(pos + 1 + offset + child.nodeSize);
                    if (isFoldingHeading(child)) {
                        tr.delete(from, to);
                        return false;
                    }
                    if (child.isBlock) return true;
                    if (isContentInline(child)) {
                        for (const mark of child.marks) {
                            if (!isContentMark(mark)) tr.removeMark(from, to, mark.type);
                        }
                    } else {
                        tr.delete(from, to);
                    }
                    return false;
                });
                return false;
            });
            return tr.docChanged ? tr : null;
        },
    });
