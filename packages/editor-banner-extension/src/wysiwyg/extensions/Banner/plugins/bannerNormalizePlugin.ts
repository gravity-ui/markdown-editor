import {Fragment, type Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {BaseNode, BreakNodeName, YfmHeadingAttr} from '@gravity-ui/markdown-editor/specs';
import {bannerButtonLimit, bannerContentTokenName} from '@gravity-ui/markdown-plugin-banner';

import {buttonNodeName} from '../../Button/ButtonSpecs';
import {bannerContentMarks, bannerNodeName} from '../BannerSpecs/const';

const inlineNodes: string[] = [BreakNodeName.HardBreak, BreakNodeName.SoftBreak];

// The form the parser gives a button row: its first buttons separated by spaces.
const buttonRow = (paragraph: Node) =>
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
                if (parent?.type.name === bannerNodeName && node.type.name === BaseNode.Paragraph) {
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
                    if (typeof child.attrs[YfmHeadingAttr.Folding] === 'boolean') {
                        tr.delete(from, to);
                        return false;
                    }
                    if (child.isBlock) return true;
                    if (!child.isText && !inlineNodes.includes(child.type.name)) {
                        tr.delete(from, to);
                    } else {
                        for (const mark of child.marks) {
                            if (!bannerContentMarks.includes(mark.type.name)) {
                                tr.removeMark(from, to, mark.type);
                            }
                        }
                    }
                    return false;
                });
                return false;
            });
            return tr.docChanged ? tr : null;
        },
    });
