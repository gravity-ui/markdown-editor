import type {Node} from '#pm/model';
import {Selection, type Transaction} from '#pm/state';
import {selectCellContent} from 'src/table-utils/matrix/selection';

import {createYfmTableGeometry} from '../../../geometry';

export function setTableResultSelection(
    tr: Transaction,
    tablePos: number,
    row: number | undefined,
    col: number | undefined,
): boolean {
    const geometry = getTableResultGeometry(tr.doc, tablePos);
    if (!geometry) return false;
    if (row === undefined || col === undefined) return true;
    const cell = geometry.cellAt(
        Math.min(row, geometry.height - 1),
        Math.min(col, geometry.width - 1),
    );
    const pos = tablePos + (cell?.offset ?? 0);
    const selection = cell && selectCellContent(tr.doc, pos, false);
    tr.setSelection(selection ?? Selection.near(tr.doc.resolve(pos)));
    return true;
}

export function getTableResultGeometry(doc: Node, tablePos: number) {
    const table = doc.nodeAt(tablePos);
    if (!table) return null;
    try {
        table.check();
    } catch {
        return null;
    }
    return createYfmTableGeometry(table);
}

export function isValidCursor(index: number | undefined, size: number): boolean {
    return index === undefined || (Number.isInteger(index) && index >= 0 && index < size);
}
