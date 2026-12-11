import {Fragment, type Node} from 'prosemirror-model';
import type {EditorState, Transaction} from 'prosemirror-state';

import type {Logger} from 'src/common/logger';

import {type CellRect, type TableGeometry, getTableGeometry} from '../cell-selection/geometry';
import {contains, intersects} from '../cell-selection/rect';

import {applyTableChanges} from './changes';
import {createMatrixCell, createMatrixTable} from './create';
import {createBuildOrigin} from './html';
import {MAX_ADDED_TABLE_CELLS} from './rows';
import {selectMatrixResult} from './selection';
import {normalizeTableMatrix} from './source';
import {getTableCells} from './structure';
import type {MatrixPasteTarget} from './target';
import type {TableMatrixCell, TableMatrixSource} from './types';

export function prepareMatrixPaste(
    state: EditorState,
    input: TableMatrixSource,
    target: MatrixPasteTarget,
    logger?: Logger.ILogger,
): Transaction | null {
    try {
        const source = normalizeTableMatrix(input);
        if (!source || target.kind === 'ordinary') return null;
        if (target.kind === 'table') {
            try {
                const tr = pasteIntoTable(state, source, target);
                if (tr) return tr;
            } catch (error) {
                logger?.error(error, {event: 'paste-into-table'});
            }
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
    const height = Math.max(geometry.height, row + source.height);
    const width = Math.max(geometry.width, column + source.width);
    const overlap =
        Math.min(source.height, geometry.height - row) *
        Math.min(source.width, geometry.width - column);
    const added =
        height * width - geometry.height * geometry.width - source.height * source.width + overlap;
    if (!Number.isSafeInteger(added) || added > MAX_ADDED_TABLE_CELLS) return null;
    const {area, groups} = projectSource(source, target);
    const original: TableMatrixSource = {
        table: geometry.table,
        width: geometry.width,
        height: geometry.height,
        rows: Array.from({length: geometry.height}, (_, index) => index),
        cells: getTableCells(geometry),
    };
    const rows: {node: Node; rect: CellRect}[][] = Array.from({length: height}, () => []);
    for (const owner of original.cells) {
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
    for (let top = 0; top < height; top++) {
        for (let left = top < geometry.height ? geometry.width : 0; left < width; left++) {
            const rect = {top, left, bottom: top + 1, right: left + 1};
            if (intersects(rect, area)) continue;
            const template = nearestCell(geometry, rect);
            const node = createMatrixCell(state.schema, adapter, {
                source: {rect, node: template.node.type.create()},
                contributions: [],
                origin: original,
                rect,
                target: {table: geometry.table, cell: template.node},
            });
            if (!node) return null;
            rows[top].push({node, rect});
        }
    }
    const snapshot = adapter.buildTable(state.schema, {
        operation: 'update',
        rows: rows.map((cells) =>
            cells.sort((a, b) => a.rect.left - b.rect.left).map((cell) => cell.node),
        ),
        origin: createBuildOrigin(original),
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
        bottom: row + source.height,
        right: column + source.width,
    };
    const projected = source.cells.map((cell) => ({
        cell,
        rect: {
            top: row + cell.rect.top,
            left: column + cell.rect.left,
            bottom: row + cell.rect.bottom,
            right: column + cell.rect.right,
        },
    }));
    const preserveGrid = geometry.cellsInRect(area).some((cell) => !contains(area, cell.rect));
    const groups: CellGroup[] = [];
    if (preserveGrid) {
        const owners = new Map<string, CellGroup>();
        for (const {cell, rect} of projected) {
            const first = geometry.cellAt(rect.top, rect.left)?.rect ?? rect;
            for (let targetRow = rect.top; targetRow < rect.bottom; targetRow++) {
                for (let targetColumn = rect.left; targetColumn < rect.right; targetColumn++) {
                    const owner = geometry.cellAt(targetRow, targetColumn) ?? {
                        rect: {
                            top: targetRow,
                            left: targetColumn,
                            bottom: targetRow + 1,
                            right: targetColumn + 1,
                        },
                        node: nearestCell(geometry, {top: targetRow, left: targetColumn}).node,
                    };
                    const key = `${owner.rect.top}:${owner.rect.left}`;
                    if (!owners.has(key)) {
                        owners.set(key, {
                            rect: owner.rect,
                            target: owner.node,
                            source: cell,
                            contributions: [],
                        });
                    }
                }
            }
            const group = owners.get(`${first.top}:${first.left}`);
            if (!group) throw new RangeError('Missing projected cell');
            if (!group.contributions.length) group.source = cell;
            group.contributions.push(cell);
        }
        groups.push(...owners.values());
    } else {
        for (const {cell, rect} of projected) {
            groups.push({
                rect,
                target: nearestCell(geometry, rect).node,
                source: cell,
                contributions: [cell],
            });
        }
    }
    return {area, groups};
}

function nearestCell(geometry: TableGeometry, rect: Pick<CellRect, 'top' | 'left'>) {
    const cell = geometry.cellAt(
        Math.min(rect.top, geometry.height - 1),
        Math.min(rect.left, geometry.width - 1),
    );
    if (!cell) throw new RangeError('Missing target cell');
    return cell;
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
        const cells = getTableCells(geometry);
        const selection = selectMatrixResult(tr.doc, tablePos, geometry, cells, cells[0]);
        if (!selection) continue;
        tr.setSelection(selection);
        table.check();
        return tr;
    }
    return null;
}
