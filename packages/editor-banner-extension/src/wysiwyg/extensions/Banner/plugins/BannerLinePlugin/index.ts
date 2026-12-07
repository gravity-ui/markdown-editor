import {pType} from '@gravity-ui/markdown-editor';
import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {Plugin, Selection} from '@gravity-ui/markdown-editor/pm/state.js';
import {bannerImageTokenName} from '@gravity-ui/markdown-plugin-banner';

import {bannerNodeType} from '../../BannerSpecs';
import {isSpace} from '../../commands';

const isBlankLine = (node: Node) =>
    node.type === pType(node.type.schema) && node.children.every(isSpace);

/**
 * A line of the banner without text and buttons, such as a row after its last button, is removed:
 * the cursor would stop on it unseen. An image pasted into a centered banner is removed too:
 * a centered text leaves no side for it. The only child of a banner stays.
 */
export const bannerLinePlugin = () =>
    new Plugin({
        appendTransaction(transactions, _oldState, state) {
            if (!transactions.some((tr) => tr.docChanged)) return null;
            const banner = bannerNodeType(state.schema);
            const lines: {from: number; to: number}[] = [];
            state.doc.descendants((node, pos) => {
                if (node.type !== banner) return !node.isTextblock;
                const extra: typeof lines = [];
                const centered = node.attrs.halign === 'center';
                node.forEach((child, offset) => {
                    const from = pos + 1 + offset;
                    const image = centered && child.type.name === bannerImageTokenName;
                    if (image || isBlankLine(child)) extra.push({from, to: from + child.nodeSize});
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
