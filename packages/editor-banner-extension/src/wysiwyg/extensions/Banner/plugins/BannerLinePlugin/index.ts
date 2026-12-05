import {pType} from '@gravity-ui/markdown-editor';
import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {Plugin, Selection} from '@gravity-ui/markdown-editor/pm/state.js';

import {bannerNodeType} from '../../BannerSpecs';
import {isSpace} from '../../commands';

const isBlankLine = (node: Node) => {
    let blank = node.type === pType(node.type.schema);
    node.forEach((child) => {
        blank &&= isSpace(child);
    });
    return blank;
};

/**
 * A line of the banner without text and buttons, such as a row after its last button, is removed:
 * the cursor would stop on it unseen. The only child of a banner stays.
 */
export const bannerLinePlugin = () =>
    new Plugin({
        appendTransaction(transactions, _oldState, state) {
            if (!transactions.some((tr) => tr.docChanged)) return null;
            const banner = bannerNodeType(state.schema);
            const lines: {from: number; to: number}[] = [];
            state.doc.descendants((node, pos) => {
                if (node.type !== banner) return !node.isTextblock;
                const blank: typeof lines = [];
                node.forEach((child, offset) => {
                    const from = pos + 1 + offset;
                    if (isBlankLine(child)) blank.push({from, to: from + child.nodeSize});
                });
                lines.push(...(blank.length === node.childCount ? blank.slice(1) : blank));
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
