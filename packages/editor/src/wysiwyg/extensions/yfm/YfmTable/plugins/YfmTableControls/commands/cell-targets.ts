import type {Node} from 'prosemirror-model';
import type {EditorState} from 'prosemirror-state';

import {TableDesc} from 'src/wysiwyg/utils/table/table-desc';

export type CellTargets = {
    tablePos: number;
    rows?: number[];
    cols?: number[];
    /** Adds individual cells to the rows and columns. Coordinates start at zero. */
    cells?: {row: number; col: number}[];
};

export function getTargetCells(state: EditorState, params: CellTargets) {
    if (!params.rows && !params.cols && !params.cells) return null;

    const table = state.doc.nodeAt(params.tablePos);
    const tableDesc = table && TableDesc.create(table)?.bind(params.tablePos);
    if (!tableDesc) return null;

    const targets = new Map<number, {node: Node; isHeader: boolean}>();
    const addCell = (row: number, col: number) => {
        const cell = tableDesc.base.rowsDesc[row].cells[col];
        if (cell.type === 'virtual') return;
        const pos = tableDesc.getPosForCell(row, col);
        if (pos.type === 'real') {
            targets.set(pos.from, {node: cell.node, isHeader: tableDesc.base.isHeaderRow(row)});
        }
    };

    for (const {row, col} of params.cells ?? []) {
        const owner = getCellOwner(tableDesc.base, row, col);
        if (!owner) return null;
        addCell(...owner);
    }
    for (const row of params.rows ?? []) {
        for (let col = 0; col < tableDesc.cols; col++) addCell(row, col);
    }
    for (const col of params.cols ?? []) {
        for (let row = 0; row < tableDesc.rows; row++) addCell(row, col);
    }
    return targets;
}

function getCellOwner(table: TableDesc, row: number, col: number): [number, number] | undefined {
    if (!Number.isInteger(row) || !Number.isInteger(col)) return undefined;
    const cell = table.rowsDesc[row]?.cells[col];
    if (!cell) return undefined;
    return cell.type === 'virtual' ? (cell.rowspan ?? cell.colspan) : [row, col];
}
