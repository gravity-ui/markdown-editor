import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import {Plugin, Selection} from '@gravity-ui/markdown-editor/pm/state';
import {pType} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {bannerActionsTokenName, bannerImageTokenName} from '@gravity-ui/markdown-plugin-banner';

import {bannerNodeType} from '../../BannerSpecs';
import {mayChangeBanner} from '../bannerContentPlugin';

const isBlankLine = (node: Node) =>
    node.type === pType(node.type.schema) &&
    node.children.every((child) => child.isText && !child.text?.trim());

/**
 * A line of the banner without text and actions without buttons, such as after
 * a deletion of the last button, are removed: the cursor would stop on them unseen. An image pasted
 * into a centered banner is removed too: a centered text leaves no side for it. The only child of
 * a banner stays.
 */
export const bannerLinePlugin = () =>
    new Plugin({
        appendTransaction(transactions, _oldState, state) {
            if (!transactions.some(mayChangeBanner)) return null;
            const banner = bannerNodeType(state.schema);
            const lines: {from: number; to: number}[] = [];
            state.doc.descendants((node, pos) => {
                if (node.type !== banner) return !node.isTextblock;
                const extra: typeof lines = [];
                const centered = node.attrs.halign === 'center';
                node.forEach((child, offset) => {
                    const from = pos + 1 + offset;
                    const image = centered && child.type.name === bannerImageTokenName;
                    const empty =
                        child.type.name === bannerActionsTokenName &&
                        child.children.every((item) => item.isText);
                    if (image || empty || isBlankLine(child)) {
                        extra.push({from, to: from + child.nodeSize});
                    }
                });
                lines.push(...(extra.length === node.childCount ? extra.slice(1) : extra));
                return true;
            });
            if (!lines.length) return null;
            const {tr} = state;
            for (const {from, to} of [...lines].reverse()) tr.delete(from, to);
            const {head} = state.selection;
            const line = lines.find(({from, to}) => head > from && head < to);
            if (!line) return tr;
            // The cursor of a removed line moves to the end of the part before it.
            return tr.setSelection(Selection.near(tr.doc.resolve(tr.mapping.map(line.from)), -1));
        },
    });
