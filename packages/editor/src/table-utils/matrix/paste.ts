import {Fragment, type Node} from 'prosemirror-model';
import type {EditorState, Transaction} from 'prosemirror-state';

import {type CellRect, type MappedCell, getTableGeometry} from '../cell-selection/geometry';
import {contains, intersects} from '../cell-selection/rect';

import {applyTableChanges} from './changes';
import {createMatrixCell, createMatrixTable} from './create';
import {createBuildOrigin} from './html';
import {selectMatrixResult} from './selection';
import {normalizeTableMatrix} from './source';
import type {MatrixPasteTarget} from './target';
import type {TableMatrixCell, TableMatrixSource} from './types';

export function prepareMatrixPaste(
    state: EditorState,
    input: TableMatrixSource,
    target: MatrixPasteTarget,
): Transaction | null {
    try {
        const source = normalizeTableMatrix(input);
        if (!source || target.kind === 'ordinary') return null;
        if (target.kind === 'table') {
            const tr = pasteIntoTable(state, source, target);
            if (tr) return tr;
        }
        return insertStandaloneTable(state, source, target);
    } catch {
        return null;
    }
}

function pasteIntoTable(
    state: EditorState,
    source: TableMatrixSource,
    target: Extract<MatrixPasteTarget, {kind: 'table'}>,
): Transaction | null {
    const {geometry, tablePos, row, column} = target;
    const adapter = geometry.table.type.spec.tableMatrix;
    if (!adapter) return null;
    if (!adapter.read(geometry.table)) return null;
    const {area, groups} = projectSource(source, target);
    const rows: {node: Node; rect: CellRect}[][] = Array.from({length: geometry.height}, () => []);
    for (const owner of geometry.cellsInRect({
        top: 0,
        left: 0,
        bottom: geometry.height,
        right: geometry.width,
    })) {
        if (!intersects(owner.rect, area))
            rows[owner.rect.top].push({node: owner.node, rect: owner.rect});
    }
    for (const group of groups) {
        const node = createMatrixCell(state.schema, adapter, {
            ...group,
            origin: source,
            target: {table: geometry.table, cell: group.target},
        });
        if (!node) return null;
        rows[group.rect.top].push({node, rect: group.rect});
    }
    const snapshot = adapter.buildTable(state.schema, {
        operation: 'update',
        rows: rows.map((cells) =>
            cells.sort((a, b) => a.rect.left - b.rect.left).map((cell) => cell.node),
        ),
        origin: createBuildOrigin({
            table: geometry.table,
            rows: Array.from({length: geometry.height}, (_, index) => index),
        }),
    });
    if (!snapshot) return null;
    const tr = state.tr;
    if (!applyTableChanges(tr, tablePos, snapshot.table)) return null;
    const result = getTableGeometry(tr.doc.nodeAt(tablePos)!);
    if (!result) return null;
    const cells = groups.map((group) => result.cellAt(group.rect.top, group.rect.left)!);
    const start = result.cellAt(row, column);
    if (!start) return null;
    const selection = selectMatrixResult(tr.doc, tablePos, result, cells, start);
    if (!selection) return null;
    tr.setSelection(selection);
    result.table.check();
    return tr;
}

type CellGroup = {
    rect: CellRect;
    target: Node;
    source: TableMatrixCell;
    contributions: TableMatrixCell[];
};

function projectSource(
    source: TableMatrixSource,
    target: Extract<MatrixPasteTarget, {kind: 'table'}>,
) {
    const {geometry, row, column} = target;
    const area = {
        top: row,
        left: column,
        bottom: Math.min(row + source.height, geometry.height),
        right: Math.min(column + source.width, geometry.width),
    };
    const projected = source.cells.map((cell) => ({
        cell,
        rect: {
            top: Math.min(row + cell.rect.top, geometry.height - 1),
            left: Math.min(column + cell.rect.left, geometry.width - 1),
            bottom: Math.min(row + cell.rect.bottom, geometry.height),
            right: Math.min(column + cell.rect.right, geometry.width),
        },
    }));
    const preserveGrid =
        geometry.cellsInRect(area).some((cell) => !contains(area, cell.rect)) ||
        // Moving a cell's start onto the table edge makes it overlap another cell.
        source.cells.some(
            ({rect}) => row + rect.top >= geometry.height || column + rect.left >= geometry.width,
        );
    const groups: CellGroup[] = [];
    if (preserveGrid) {
        const owners = new Map<MappedCell, CellGroup>();
        for (const {cell, rect} of projected) {
            const first = geometry.cellAt(rect.top, rect.left)!;
            for (let targetRow = rect.top; targetRow < rect.bottom; targetRow++) {
                for (let targetColumn = rect.left; targetColumn < rect.right; targetColumn++) {
                    const owner = geometry.cellAt(targetRow, targetColumn)!;
                    if (!owners.has(owner)) {
                        owners.set(owner, {
                            rect: owner.rect,
                            target: owner.node,
                            source: cell,
                            contributions: [],
                        });
                    }
                }
            }
            const group = owners.get(first)!;
            if (!group.contributions.length) group.source = cell;
            group.contributions.push(cell);
        }
        groups.push(...owners.values());
    } else {
        for (const {cell, rect} of projected) {
            groups.push({
                rect,
                target: geometry.cellAt(rect.top, rect.left)!.node,
                source: cell,
                contributions: [cell],
            });
        }
    }
    return {area, groups};
}

function insertStandaloneTable(
    state: EditorState,
    source: TableMatrixSource,
    target: MatrixPasteTarget,
): Transaction | null {
    const types = Object.values(state.schema.nodes)
        .filter((type) => type.spec.tableGeometry && type.spec.tableMatrix)
        .sort((a, b) => Number(b === source.table.type) - Number(a === source.table.type));
    for (const type of types) {
        const adapter = type.spec.tableMatrix!;
        const snapshot = createMatrixTable(state.schema, adapter, source);
        if (!snapshot) continue;
        const {table} = snapshot;
        const tr = state.tr;
        let tablePos: number | undefined;
        if (target.kind === 'table') {
            const $table = state.doc.resolve(target.tablePos);
            const index = $table.index() + 1;
            if (!$table.parent.canReplace(index, index, Fragment.from(table))) continue;
            tablePos = target.tablePos + target.geometry.table.nodeSize;
            tr.insert(tablePos, table);
        } else {
            tr.replaceSelectionWith(table, false);
            tr.doc.descendants((node, pos) => {
                if (node === table) tablePos = pos;
                return tablePos === undefined;
            });
        }
        if (tablePos === undefined) continue;
        const geometry = getTableGeometry(table);
        if (!geometry) continue;
        const cells = geometry.cellsInRect({
            top: 0,
            left: 0,
            bottom: geometry.height,
            right: geometry.width,
        });
        const selection = selectMatrixResult(tr.doc, tablePos, geometry, cells, cells[0]);
        if (!selection) continue;
        tr.setSelection(selection);
        table.check();
        return tr;
    }
    return null;
}
