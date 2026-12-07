import {Fragment, type Node} from 'prosemirror-model';

import {
    type CellRect,
    type MappedCell,
    type TableGeometry,
    createTableGeometry,
} from 'src/table-utils/cell-selection/geometry';
import {MAX_COLSPAN, TableDesc} from 'src/table-utils/table-desc';

import {YfmTableAttr} from './YfmTableSpecs/const';

const MAX_VIRTUAL_POSITIONS = 1_000_000;

const cache = new WeakMap<Node, TableGeometry>();

export function createYfmTableGeometry(table: Node): TableGeometry | null {
    const cached = cache.get(table);
    if (cached) return cached;
    if (!hasSupportedYfmTableSize(table)) return null;
    const desc = TableDesc.create(table);
    if (!desc) return null;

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
    cache.set(table, geometry);

    return geometry;
}

export function hasSupportedYfmTableSize(table: Node): boolean {
    let positions = 0;
    let cells = 0;
    let valid = true;
    table.lastChild?.forEach((row) => {
        row.forEach((cell) => {
            const colspan = readYfmSpan(cell.attrs[YfmTableAttr.Colspan]);
            const rowspan = readYfmSpan(cell.attrs[YfmTableAttr.Rowspan]);
            if (
                !Number.isSafeInteger(colspan) ||
                !Number.isSafeInteger(rowspan) ||
                colspan < 1 ||
                colspan > MAX_COLSPAN ||
                rowspan < 1
            ) {
                valid = false;
                return;
            }
            positions += colspan * rowspan;
            cells++;
        });
    });
    return valid && Number.isSafeInteger(positions) && positions - cells <= MAX_VIRTUAL_POSITIONS;
}

export function readYfmSpan(value: unknown): number {
    if (value === null || value === undefined) return 1;
    return typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value.trim()))
        ? Number(value)
        : NaN;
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
