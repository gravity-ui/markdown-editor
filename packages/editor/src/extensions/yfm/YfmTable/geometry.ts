import {Fragment, type Node} from 'prosemirror-model';

import {
    type CellRect,
    type MappedCell,
    type TableGeometry,
    createTableGeometry,
} from 'src/table-utils/cell-selection/geometry';
import {TableDesc} from 'src/table-utils/table-desc';

import {YfmTableAttr} from './YfmTableSpecs/const';

const cache = new WeakMap<TableDesc, TableGeometry>();

export function createYfmTableGeometry(table: Node): TableGeometry | null {
    const desc = TableDesc.create(table);
    if (!desc) return null;

    const cached = cache.get(desc);
    if (cached) return cached;

    const cells: MappedCell[] = [];
    desc.rowsDesc.forEach((row, top) => {
        row.cells.forEach((cell, left) => {
            if (cell.type !== 'real') return;
            const pos = desc.getRelativePosForCell(top, left);
            if (pos.type !== 'real') return;
            cells.push({
                offset: pos.from,
                node: cell.node,
                rect: {
                    top,
                    left,
                    bottom: top + (cell.rowspan ?? 1),
                    right: left + (cell.colspan ?? 1),
                },
            });
        });
    });

    const geometry = createTableGeometry(table, desc.cols, desc.rows, cells, (rect) =>
        copyRect(table, desc, rect),
    );
    cache.set(desc, geometry);

    return geometry;
}

function copyRect(table: Node, desc: TableDesc, {top, left, bottom, right}: CellRect): Node {
    const rows = desc.rowsDesc.slice(top, bottom).map(({node, cells}) => {
        const selected = cells
            .slice(left, right)
            .flatMap((cell) => (cell.type === 'real' ? [cell.node] : []));
        return node.copy(Fragment.from(selected));
    });
    const body = table.child(0).copy(Fragment.from(rows));
    const headerRows = Math.max(0, Math.min(bottom, desc.headerRows) - top);
    if (headerRows === desc.headerRows) return table.copy(Fragment.from(body));
    return table.type.create(
        {...table.attrs, [YfmTableAttr.HeaderRows]: headerRows},
        body,
        table.marks,
    );
}
