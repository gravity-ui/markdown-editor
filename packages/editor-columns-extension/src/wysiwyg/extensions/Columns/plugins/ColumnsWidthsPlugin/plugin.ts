import {Plugin, type Transaction} from '@gravity-ui/markdown-editor/pm/state';
import {columnsWidths} from '@gravity-ui/markdown-plugin-columns';

import {columnsNodeType} from '../../ColumnsSpecs';

/** Pasted, moved or removed columns get widths that fill the grid of their section. */
export const columnsWidthsPlugin = () =>
    new Plugin({
        appendTransaction(transactions, _oldState, state) {
            if (!transactions.some((tr) => tr.docChanged)) return null;
            const type = columnsNodeType(state.schema);
            let tr: Transaction | null = null;
            state.doc.descendants((node, pos) => {
                if (node.type !== type) return !node.isTextblock;
                const widths = columnsWidths(node.children.map((column) => column.attrs.width));
                node.forEach((column, offset, index) => {
                    if (column.attrs.width === widths[index]) return;
                    tr ??= state.tr;
                    tr.setNodeAttribute(pos + 1 + offset, 'width', widths[index]);
                });
                return true;
            });
            return tr;
        },
    });
