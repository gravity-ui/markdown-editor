import {closeHistory} from 'prosemirror-history';
import type {Node} from 'prosemirror-model';
import type {Transaction} from 'prosemirror-state';
import type {EditorView} from 'prosemirror-view';

import type {
    TableCellRealDesc,
    TableColumnRange,
    TableDesc,
    TableDescBinded,
    TableRowRange,
} from 'src/wysiwyg/utils/table/table-desc';

import {YfmTableAttr} from '../../YfmTableSpecs/const';
import {getCellAlignmentAxes} from '../../YfmTableSpecs/utils';

export type SelectedCellPos = {
    from: number;
    to: number;
    node: Node;
    isHeader: boolean;
    mods: {
        'first-row'?: boolean;
        'last-row'?: boolean;
        'first-column'?: boolean;
        'last-column'?: boolean;
    };
};

export type RemoveRangeParams =
    | {rangeIdx: number; range?: never}
    | {range: {startIdx: number; endIdx: number}; rangeIdx?: never};

export function dispatchCellAction(view: EditorView, tr: Transaction) {
    if (!tr.docChanged) return;
    view.dispatch(closeHistory(tr));
    view.dispatch(closeHistory(view.state.tr));
}

export function resolveRemovalRange(
    table: TableDesc,
    axis: 'row' | 'column',
    {range, rangeIdx}: RemoveRangeParams,
) {
    const size = axis === 'row' ? table.rows : table.cols;
    if (size < 2) return null;
    if (!range) {
        const ranges = axis === 'row' ? table.getRowRanges() : table.getColumnRanges();
        return ranges[rangeIdx];
    }
    if (
        rangeIdx !== undefined ||
        !Number.isInteger(range.startIdx) ||
        !Number.isInteger(range.endIdx) ||
        range.startIdx < 0 ||
        range.startIdx > range.endIdx ||
        range.endIdx >= size
    )
        return null;
    return range;
}

export function getSelectedCellsForRows(
    tableDesc: TableDescBinded,
    range: TableRowRange,
): SelectedCellPos[] {
    const cells: SelectedCellPos[] = [];

    for (let rowIdx = range.startIdx; rowIdx <= range.endIdx; rowIdx++) {
        for (let colIdx = 0; colIdx < tableDesc.cols; colIdx++) {
            const cell = getSelectedCellPos(tableDesc, rowIdx, colIdx);
            if (cell) cells.push(cell);
        }
    }

    return cells;
}

export function getSelectedCellsForColumns(
    tableDesc: TableDescBinded,
    range: TableColumnRange,
): SelectedCellPos[] {
    const cells: SelectedCellPos[] = [];

    for (let rowIdx = 0; rowIdx < tableDesc.rows; rowIdx++) {
        for (let colIdx = range.startIdx; colIdx <= range.endIdx; colIdx++) {
            const cell = getSelectedCellPos(tableDesc, rowIdx, colIdx);
            if (cell) cells.push(cell);
        }
    }

    return cells;
}

function getSelectedCellPos(
    tableDesc: TableDescBinded,
    rowIdx: number,
    colIdx: number,
): SelectedCellPos | null {
    const pos = tableDesc.getPosForCell(rowIdx, colIdx);
    if (pos.type === 'virtual') return null;

    const {node, rowspan, colspan} = tableDesc.base.rowsDesc[rowIdx].cells[
        colIdx
    ] as TableCellRealDesc;
    const cell: SelectedCellPos = {
        node,
        isHeader: tableDesc.base.isHeaderRow(rowIdx),
        from: pos.from,
        to: pos.to,
        mods: {
            'first-row': rowIdx === 0,
            'last-row': rowIdx === tableDesc.rows - 1,
            'first-column': colIdx === 0,
            'last-column': colIdx === tableDesc.cols - 1,
        },
    };

    if (rowspan && rowspan > 0 && rowIdx + rowspan >= tableDesc.rows) {
        cell.mods['last-row'] = true;
    }
    if (colspan && colspan > 0 && colIdx + colspan >= tableDesc.cols) {
        cell.mods['last-column'] = true;
    }

    return cell;
}

export function getInheritedCellAttrs(
    table: TableDesc,
    row: number | undefined,
    col: number | undefined,
) {
    if (row === undefined || col === undefined) return undefined;
    const owner = getCellOwner(table, row, col);
    if (!owner) return undefined;
    const cell = table.rowsDesc[owner[0]].cells[owner[1]];
    if (cell.type !== 'real') return undefined;

    const {attrs} = cell.node;
    const bg = attrs[YfmTableAttr.CellBg] || null;
    const {halign, valign} = getCellAlignmentAxes(attrs);
    return {
        [YfmTableAttr.CellBg]: bg,
        [YfmTableAttr.CellHAlign]: halign,
        [YfmTableAttr.CellVAlign]: valign,
    };
}

export function getCellOwner(
    table: TableDesc,
    row: number,
    col: number,
): [number, number] | undefined {
    if (!Number.isInteger(row) || !Number.isInteger(col)) return undefined;
    const cell = table.rowsDesc[row]?.cells[col];
    if (!cell) return undefined;
    return cell.type === 'virtual' ? (cell.rowspan ?? cell.colspan) : [row, col];
}
