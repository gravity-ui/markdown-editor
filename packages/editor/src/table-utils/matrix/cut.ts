import type {Node} from 'prosemirror-model';
import {type EditorState, Selection, type Transaction} from 'prosemirror-state';

import {type TableGeometry, getTableGeometry} from '../cell-selection/geometry';
import {intersects} from '../cell-selection/rect';
import {type TableCellSelection, prepareCellClear} from '../cell-selection/selection';

import {applyTableChanges} from './changes';
import {createBuildOrigin} from './html';
import {selectCellContent} from './selection';
import type {TableMatrixSnapshot, TableRange, TableStructure} from './types';

export function prepareMatrixCut(
    state: EditorState,
    selection: TableCellSelection,
): Transaction | null {
    try {
        return cutTable(state, selection);
    } catch {
        return null;
    }
}

function cutTable(state: EditorState, selection: TableCellSelection): Transaction | null {
    const {geometry, rect, tablePos} = selection;
    const adapter = geometry.table.type.spec.tableMatrix;
    if (!adapter) return null;
    if (selection.isRowSelection() && selection.isColSelection()) {
        const tr = state.tr.delete(
            selection.tablePos,
            selection.tablePos + selection.geometry.table.nodeSize,
        );
        tr.setSelection(
            Selection.near(tr.doc.resolve(Math.min(selection.tablePos, tr.doc.content.size))),
        );
        return tr;
    }
    const removeRows = selection.isRowSelection();
    if (!removeRows && !selection.isColSelection()) {
        const tr = prepareCellClear(state, selection);
        tr?.doc.nodeAt(tablePos)!.check();
        return tr;
    }
    const height = geometry.height - (removeRows ? rect.bottom - rect.top : 0);
    const rows: Node[][] = Array.from({length: height}, () => []);
    for (const cell of geometry.cellsInRect({
        top: 0,
        left: 0,
        bottom: geometry.height,
        right: geometry.width,
    })) {
        if (intersects(cell.rect, rect)) continue;
        const row =
            cell.rect.top -
            (removeRows && cell.rect.top >= rect.bottom ? rect.bottom - rect.top : 0);
        rows[row].push(cell.node);
    }
    const structure = adapter.read(geometry.table);
    if (!structure) return null;
    const retainedRows = Array.from({length: geometry.height}, (_, index) => index).filter(
        (row) => !removeRows || row < rect.top || row >= rect.bottom,
    );
    const snapshot = adapter.buildTable(state.schema, {
        operation: 'update',
        rows,
        origin: createBuildOrigin({table: geometry.table, rows: retainedRows}),
    });
    if (!snapshot) return null;
    const tr = state.tr;
    if (
        !snapshot.table.eq(geometry.table) &&
        !deleteSelectedRanges(tr, selection, structure, snapshot)
    )
        return null;
    if (!applyTableChanges(tr, tablePos, snapshot.table)) return null;
    const result = getTableGeometry(tr.doc.nodeAt(tablePos)!);
    if (!result) return null;
    const cell = result.cellAt(
        Math.min(rect.top, result.height - 1),
        Math.min(rect.left, result.width - 1),
    );
    if (!cell) return null;
    const nextSelection = selectCellContent(tr.doc, tablePos + cell.offset, false);
    if (!nextSelection) return null;
    tr.setSelection(nextSelection);
    result.table.check();
    return tr;
}

function deleteSelectedRanges(
    tr: Transaction,
    selection: TableCellSelection,
    structure: TableStructure,
    result: TableMatrixSnapshot,
): boolean {
    const {geometry, rect, tablePos} = selection;
    if (!validStructure(geometry, structure)) return false;
    const ranges: {from: number; to: number}[] = [];
    if (selection.isRowSelection()) {
        for (const row of structure.rows.slice(rect.top, rect.bottom)) {
            ranges.push({from: tablePos + row.from, to: tablePos + row.to});
        }
    } else {
        for (const cell of geometry.cellsInRect(rect)) {
            const range = structure.cellRanges?.get(cell.offset) ?? {
                from: cell.offset,
                to: cell.offset + cell.node.nodeSize,
            };
            ranges.push({from: tablePos + range.from, to: tablePos + range.to});
        }
    }
    ranges.sort((a, b) => a.from - b.from);
    for (let index = ranges.length - 1; index >= 0; index--) {
        const to = ranges[index].to;
        let from = ranges[index].from;
        while (index > 0 && ranges[index - 1].to === from) from = ranges[--index].from;
        deleteWithEmptyParents(tr, tablePos, from, to);
    }
    return !selection.isRowSelection() || deleteMovedRows(tr, selection, structure, result);
}

function deleteMovedRows(
    tr: Transaction,
    selection: TableCellSelection,
    structure: TableStructure,
    result: TableMatrixSnapshot,
): boolean {
    const {rect, tablePos} = selection;
    const geometry = getTableGeometry(result.table);
    const resultStructure = result.table.type.spec.tableMatrix?.read(result.table);
    if (!geometry || !resultStructure || !validStructure(geometry, resultStructure)) return false;
    let keptIndex = result.rect.top;
    for (const [index, row] of structure.rows.entries()) {
        if (index >= rect.top && index < rect.bottom) continue;
        const next = resultStructure.rows[keptIndex++];
        const table = tr.doc.nodeAt(tablePos);
        if (!next || !table) return false;
        const from = tr.mapping.map(tablePos + row.from, 1);
        const to = tr.mapping.map(tablePos + row.to, -1);
        const current = {from: from - tablePos, to: to - tablePos};
        // Compare paths after removing earlier rows and their empty parents.
        if (!sameParent(table, current, result.table, next)) {
            deleteWithEmptyParents(tr, tablePos, from, to);
        }
    }
    return true;
}

function sameParent(before: Node, row: TableRange, after: Node, next: TableRange): boolean {
    const from = before.resolve(row.from - 1);
    const to = after.resolve(next.from - 1);
    if (from.depth !== to.depth) return false;
    for (let depth = 1; depth <= from.depth; depth++) {
        if (
            from.index(depth - 1) !== to.index(depth - 1) ||
            !from.node(depth).sameMarkup(to.node(depth))
        )
            return false;
    }
    return true;
}

function deleteWithEmptyParents(tr: Transaction, tablePos: number, from: number, to: number) {
    const $from = tr.doc.resolve(from);
    const $to = tr.doc.resolve(to);
    // Remove empty required parents before ProseMirror fills them with new nodes.
    let start = from;
    let end = to;
    for (let depth = Math.min($from.depth, $to.depth); depth > 0; depth--) {
        if (
            $from.before(depth) <= tablePos ||
            $from.node(depth) !== $to.node(depth) ||
            $from.start(depth) !== start ||
            $to.end(depth) !== end ||
            $from.node(depth).type.contentMatch.validEnd
        )
            break;
        start = $from.before(depth);
        end = $to.after(depth);
        if ($from.node(depth - 1).canReplace($from.index(depth - 1), $to.indexAfter(depth - 1))) {
            tr.delete(start, end);
            return;
        }
    }
    tr.delete(from, to);
}

function validStructure(geometry: TableGeometry, structure: TableStructure): boolean {
    const {table, width, height} = geometry;
    if (structure.rows.length !== height) return false;
    const nodeSizes = new Map<number, number>();
    table.descendants((node, offset) => {
        nodeSizes.set(offset + 1, node.nodeSize);
        return !geometry.cellAtOffset(offset + 1);
    });
    let end = 0;
    for (const row of structure.rows) {
        if (!validRange(nodeSizes, row) || row.from < end) return false;
        end = row.to;
    }
    const cells = [...geometry.cellsInRect({top: 0, left: 0, bottom: height, right: width})].sort(
        (a, b) => a.offset - b.offset,
    );
    let overrides = 0;
    for (const [index, cell] of cells.entries()) {
        const row = structure.rows[cell.rect.top];
        const bounds = {from: cell.offset, to: cell.offset + cell.node.nodeSize};
        if (!row || !contains(row, bounds)) return false;
        const range = structure.cellRanges?.get(cell.offset);
        if (!range) continue;
        overrides++;
        const previous = cells[index - 1];
        const next = cells[index + 1];
        if (
            !validRange(nodeSizes, range) ||
            !contains(range, bounds) ||
            !contains(row, range) ||
            (previous && range.from < previous.offset + previous.node.nodeSize) ||
            (next && range.to > next.offset)
        )
            return false;
    }
    return overrides === (structure.cellRanges?.size ?? 0);
}

function validRange(nodeSizes: ReadonlyMap<number, number>, range: TableRange): boolean {
    return (
        Number.isSafeInteger(range.from) &&
        Number.isSafeInteger(range.to) &&
        nodeSizes.get(range.from) === range.to - range.from
    );
}

function contains(outer: TableRange, inner: TableRange): boolean {
    return outer.from <= inner.from && outer.to >= inner.to;
}
