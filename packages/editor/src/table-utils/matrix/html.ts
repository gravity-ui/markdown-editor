import {DOMSerializer, type Schema} from 'prosemirror-model';

import {getTableGeometry} from '../cell-selection/geometry';

import type {
    TableBuildOrigin,
    TableClipboard,
    TableMatrixCell,
    TableMatrixCellInput,
    TableMatrixOrigin,
    TableMatrixSource,
} from './types';

export function createCellInput(input: Omit<TableMatrixCellInput, 'html'>): TableMatrixCellInput {
    let html: HTMLTableCellElement | undefined;
    return {
        ...input,
        get html() {
            html ??= cellSpans(cellShell(originSource(input.origin), input.source), input.source);
            return html;
        },
    };
}

export function createBuildOrigin(origin: TableMatrixOrigin): TableBuildOrigin {
    let html: HTMLTableElement | undefined;
    return {
        ...origin,
        get html() {
            html ??= sourceShell(originSource(origin));
            return html;
        },
    };
}

export function serializeMatrixHtml(
    source: TableMatrixSource,
    schema: Schema,
    clipboard?: TableClipboard,
    serializer = DOMSerializer.fromSchema(schema),
): string {
    return matrixHtml(
        source,
        (cell) => {
            const element = clipboard?.cellToHTML
                ? clipboard.cellToHTML(source, cell)
                : serializer.serializeNode(cell.node);
            if (clipboard?.cellToHTML)
                element.appendChild(serializer.serializeFragment(cell.node.content));
            return element;
        },
        clipboard,
    ).outerHTML;
}

function cellShell(source: TableMatrixSource, cell: TableMatrixCell): globalThis.Node {
    const clipboard = source.table.type.spec.tableMatrix?.clipboard;
    const node = cell.node;
    if (clipboard?.cellToHTML) return clipboard.cellToHTML(source, cell);
    const toDOM = node.type.spec.toDOM;
    if (!toDOM) throw new RangeError('Missing table cell serializer');
    return DOMSerializer.renderSpec(document, toDOM(node)).dom;
}

function sourceShell(source: TableMatrixSource): HTMLTableElement {
    return matrixHtml(
        source,
        (cell) => cellShell(source, cell),
        source.table.type.spec.tableMatrix?.clipboard,
    );
}

function matrixHtml(
    source: TableMatrixSource,
    renderCell: (cell: TableMatrixCell) => globalThis.Node,
    clipboard?: TableClipboard,
): HTMLTableElement {
    const table = document.createElement('table');
    const body = table.appendChild(document.createElement('tbody'));
    const rows = Array.from({length: source.height}, () =>
        body.appendChild(document.createElement('tr')),
    );
    for (const cell of source.cells)
        rows[cell.rect.top].appendChild(cellSpans(renderCell(cell), cell));
    clipboard?.writeHtml?.(table, source);
    return table;
}

function cellSpans(element: globalThis.Node, cell: TableMatrixCell): HTMLTableCellElement {
    if (!(element instanceof HTMLTableCellElement)) throw new RangeError('Expected a table cell');
    element.removeAttribute('rowspan');
    element.removeAttribute('colspan');
    if (cell.rect.bottom - cell.rect.top > 1)
        element.setAttribute('rowspan', String(cell.rect.bottom - cell.rect.top));
    if (cell.rect.right - cell.rect.left > 1)
        element.setAttribute('colspan', String(cell.rect.right - cell.rect.left));
    return element;
}

function originSource(origin: TableMatrixOrigin | TableMatrixSource): TableMatrixSource {
    if ('cells' in origin) return origin;
    const geometry = getTableGeometry(origin.table);
    if (!geometry) throw new RangeError('Invalid source table');
    const cells: TableMatrixCell[] = [];
    const rowIndices = new Map(origin.rows.map((row, index) => [row, index]));
    for (const cell of geometry.cellsInRect({
        top: 0,
        left: 0,
        bottom: geometry.height,
        right: geometry.width,
    })) {
        const covered: number[] = [];
        for (let row = cell.rect.top; row < cell.rect.bottom; row++) {
            const index = rowIndices.get(row);
            if (index !== undefined) covered.push(index);
        }
        if (covered.length)
            cells.push({
                node: cell.node,
                rect: {...cell.rect, top: covered[0], bottom: covered[covered.length - 1] + 1},
            });
    }
    return {...origin, width: geometry.width, height: origin.rows.length, cells};
}
