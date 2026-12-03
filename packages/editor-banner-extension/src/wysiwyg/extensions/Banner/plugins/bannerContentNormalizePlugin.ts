import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {BreakNodeName, YfmHeadingAttr} from '@gravity-ui/markdown-editor/specs';
import {bannerContentTokenName} from '@gravity-ui/markdown-plugin-banner';

import {bannerContentMarks} from '../BannerSpecs/const';

const inlineNodes: string[] = [BreakNodeName.HardBreak, BreakNodeName.SoftBreak];

export const bannerContentNormalizePlugin = () =>
    new Plugin({
        appendTransaction: (transactions, _oldState, {doc, tr}) => {
            if (!transactions.some((change) => change.docChanged)) return null;
            doc.descendants((node, pos) => {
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
