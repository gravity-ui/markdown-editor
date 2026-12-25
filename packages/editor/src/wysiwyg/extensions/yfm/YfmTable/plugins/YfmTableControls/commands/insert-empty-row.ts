import isEqual from 'es-toolkit/compat/isEqual';
import uniqWith from 'es-toolkit/compat/uniqWith';
import type {Node} from 'prosemirror-model';

import {type Command, TextSelection} from '#pm/state';
import {
    type RealCellPos,
    type TableCellRealDesc,
    TableDesc,
} from 'src/wysiwyg/utils/table/table-desc';

import {yfmTableCellType, yfmTableRowType} from '../../../YfmTableSpecs';
import {YfmTableAttr} from '../../../YfmTableSpecs/const';
import {getInheritedCellAttrs} from '../utils';

import {isValidCursor, setTableResultSelection} from './table-result';

export type InsertEmptyRowParams = {
    tablePos: number;
    rowIndex: number;
    sourceRowIndex?: number;
    /** Sets the cursor across the changed strip. By default, keeps the existing behavior. */
    cursorCol?: number;
};

export const insertEmptyRow = (params: InsertEmptyRowParams): Command => {
    return (state, dispatch) => {
        const table = state.doc.nodeAt(params.tablePos);
        const tableDesc = table && TableDesc.create(table)?.bind(params.tablePos);
        if (!tableDesc || !isValidCursor(params.cursorCol, tableDesc.cols)) return false;

        const rowIdx = Math.min(Math.max(params.rowIndex, 0), tableDesc.rows);

        if (dispatch) {
            const posToInsert =
                rowIdx === tableDesc.rows
                    ? tableDesc.getPosForRow(rowIdx - 1).to
                    : tableDesc.getPosForRow(rowIdx).from;
            const cells: Node[] = [];
            const incrementRowspan: [number, number][] = [];
            const td = yfmTableCellType(state.schema);
            for (let colIdx = 0; colIdx < tableDesc.cols; colIdx++) {
                const cell = tableDesc.base.rowsDesc[rowIdx]?.cells[colIdx];
                if (cell?.type === 'virtual' && cell.rowspan) {
                    incrementRowspan.push(cell.rowspan);
                    continue;
                }
                const attrs = getInheritedCellAttrs(tableDesc.base, params.sourceRowIndex, colIdx);
                const newCell = td.createAndFill(attrs);
                if (!newCell) return false;
                cells.push(newCell);
            }

            const {tr} = state;
            for (const [rowIdx, colIdx] of uniqWith(incrementRowspan, isEqual)) {
                const cell = tableDesc.base.rowsDesc[rowIdx].cells[colIdx] as TableCellRealDesc;
                const cellPos = tableDesc.getPosForCell(rowIdx, colIdx) as RealCellPos;
                tr.setNodeAttribute(cellPos.from, 'rowspan', cell.rowspan! + 1);
            }
            tr.insert(posToInsert, yfmTableRowType(state.schema).create(null, cells));

            // If the new row is inserted inside the header-rows block, shrink the block
            // so the new row and everything below it stop being header rows.
            if (tableDesc.base.isHeaderRow(rowIdx)) {
                tr.setNodeAttribute(params.tablePos, YfmTableAttr.HeaderRows, rowIdx);
            }

            if (params.cursorCol === undefined) {
                tr.setSelection(TextSelection.near(tr.doc.resolve(posToInsert), 1));
            } else if (!setTableResultSelection(tr, params.tablePos, rowIdx, params.cursorCol)) {
                return false;
            }
            dispatch(tr.scrollIntoView());
        }

        return true;
    };
};
