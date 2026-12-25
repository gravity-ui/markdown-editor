import {type Command, TextSelection} from '#pm/state';
import {
    MAX_COLSPAN,
    type RealCellPos,
    type TableCellRealDesc,
    TableDesc,
} from 'src/wysiwyg/utils/table/table-desc';

import {yfmTableCellType} from '../../../YfmTableSpecs';
import {getInheritedCellAttrs} from '../utils';

import {isValidCursor, setTableResultSelection} from './table-result';

export type InsertEmptyColumnParams = {
    tablePos: number;
    colIndex: number;
    sourceColIndex?: number;
    /** Sets the cursor across the changed strip. By default, keeps the existing behavior. */
    cursorRow?: number;
};

export const insertEmptyColumn = (params: InsertEmptyColumnParams): Command => {
    return (state, dispatch) => {
        const table = state.doc.nodeAt(params.tablePos);
        const tableDesc = table && TableDesc.create(table)?.bind(params.tablePos);
        if (!tableDesc || !isValidCursor(params.cursorRow, tableDesc.rows)) return false;

        const colIdx = Math.min(Math.max(params.colIndex, 0), tableDesc.cols);

        if (dispatch) {
            const {tr} = state;
            const td = yfmTableCellType(state.schema);
            let firstCellPos: number | undefined;

            // Insert from the bottom so positions in earlier rows stay valid.
            for (let rowIdx = tableDesc.rows - 1; rowIdx >= 0; rowIdx--) {
                const row = tableDesc.base.rowsDesc[rowIdx];
                const cell = row.cells[colIdx];
                if (cell?.type === 'virtual' && cell.colspan && cell.colspan[1] !== colIdx) {
                    if (cell.rowspan) continue;
                    const ownerCol = cell.colspan[1];
                    const owner = row.cells[ownerCol] as TableCellRealDesc;
                    const colspan = (owner.colspan ?? 1) + 1;
                    if (colspan > MAX_COLSPAN) return false;
                    const pos = tableDesc.getPosForCell(rowIdx, ownerCol) as RealCellPos;
                    tr.setNodeAttribute(pos.from, 'colspan', colspan);
                    continue;
                }

                const attrs = getInheritedCellAttrs(tableDesc.base, rowIdx, params.sourceColIndex);
                const newCell = td.createAndFill(attrs);
                if (!newCell) return false;
                if (colIdx === tableDesc.cols) {
                    firstCellPos = tableDesc.getPosForRow(rowIdx).to - 1;
                } else {
                    const pos = tableDesc.getPosForCell(rowIdx, colIdx);
                    firstCellPos = pos.type === 'virtual' ? pos.closestPos : pos.from;
                }
                tr.insert(firstCellPos, newCell);
            }

            if (params.cursorRow === undefined) {
                if (firstCellPos !== undefined) {
                    tr.setSelection(TextSelection.near(tr.doc.resolve(firstCellPos), 1));
                }
            } else if (!setTableResultSelection(tr, params.tablePos, params.cursorRow, colIdx)) {
                return false;
            }
            dispatch(tr.scrollIntoView());
        }

        return true;
    };
};
