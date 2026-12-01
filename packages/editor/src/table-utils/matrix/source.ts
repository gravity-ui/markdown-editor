import type {CellRect, TableGeometry} from '../cell-selection/geometry';
import {hasCompleteTableGrid} from '../cell-selection/rect';

import type {TableMatrixCell, TableMatrixSource} from './types';

export function extractTableMatrix(
    geometry: TableGeometry,
    rect: CellRect,
): TableMatrixSource | null {
    const adapter = geometry.table.type.spec.tableMatrix;
    if (!adapter || !validRect(rect, geometry.width, geometry.height)) return null;
    const cells: TableMatrixCell[] = [];
    for (const cell of geometry.cellsInRect(rect)) {
        cells.push({node: cell.node, rect: relativeRect(cell.rect, rect)});
    }
    const source: TableMatrixSource = {
        table: geometry.table,
        rows: Array.from({length: rect.bottom - rect.top}, (_, index) => rect.top + index),
        width: rect.right - rect.left,
        height: rect.bottom - rect.top,
        cells,
    };
    if (!adapter.read(geometry.table)) return null;
    return normalizeTableMatrix(source);
}

export function normalizeTableMatrix(source: TableMatrixSource): TableMatrixSource | null {
    if (
        !Number.isSafeInteger(source.width) ||
        source.width < 1 ||
        !Number.isSafeInteger(source.height) ||
        source.height < 1 ||
        source.rows.length !== source.height ||
        source.rows.some((row) => !Number.isSafeInteger(row) || row < 0)
    )
        return null;
    if (source.cells.some((cell) => !validRect(cell.rect, source.width, source.height)))
        return null;
    if (!hasCompleteTableGrid(source.cells, source.width, source.height)) return null;
    return source.cells.every(
        (cell, index) => !index || compareCells(source.cells[index - 1], cell) <= 0,
    )
        ? source
        : {...source, cells: [...source.cells].sort(compareCells)};
}

function relativeRect(bounds: CellRect, rect: CellRect): CellRect {
    return {
        top: bounds.top - rect.top,
        left: bounds.left - rect.left,
        bottom: bounds.bottom - rect.top,
        right: bounds.right - rect.left,
    };
}

function validRect(rect: CellRect, width: number, height: number): boolean {
    return (
        Boolean(rect) &&
        [rect.top, rect.left, rect.bottom, rect.right].every(Number.isSafeInteger) &&
        rect.top >= 0 &&
        rect.left >= 0 &&
        rect.bottom > rect.top &&
        rect.right > rect.left &&
        rect.bottom <= height &&
        rect.right <= width
    );
}

function compareCells(a: TableMatrixCell, b: TableMatrixCell): number {
    return a.rect.top - b.rect.top || a.rect.left - b.rect.left;
}
