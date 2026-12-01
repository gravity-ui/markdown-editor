import {Fragment, type Node, type NodeType} from 'prosemirror-model';

import type {CellRect, MappedCell, TableGeometry} from '../cell-selection/geometry';

import type {TableMatrixSnapshot, TableRange, TableStructure} from './types';

export function readTableStructure(table: Node, rowType: NodeType): TableStructure | null {
    const rows: TableRange[] = [];
    table.descendants((node, offset) => {
        if (node.type !== rowType) return node.type !== table.type && !node.type.spec.tableGeometry;
        rows.push({from: offset + 1, to: offset + 1 + node.nodeSize});
        return false;
    });
    return rows.length ? {rows} : null;
}

export function createTableRows(
    rowType: NodeType,
    cells: readonly (readonly Node[])[],
    originals: readonly (Node | undefined)[] = [],
): Node[] | null {
    const rows: Node[] = [];
    for (const [index, row] of cells.entries()) {
        const content = Fragment.from(row);
        if (!rowType.validContent(content)) return null;
        const original = originals[index];
        rows.push(rowType.create(original?.attrs, content, original?.marks));
    }
    return rows;
}

export function createTableSnapshot(
    geometry: TableGeometry | null,
    rect?: CellRect,
): TableMatrixSnapshot | null {
    return geometry
        ? {
              table: geometry.table,
              rect: rect ?? {top: 0, left: 0, bottom: geometry.height, right: geometry.width},
          }
        : null;
}

export function getTableCells(geometry: TableGeometry): readonly MappedCell[] {
    return geometry.cellsInRect({top: 0, left: 0, bottom: geometry.height, right: geometry.width});
}
