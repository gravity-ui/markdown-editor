import {Fragment, type Node, type Schema, type Slice} from 'prosemirror-model';

import {MAX_ADDED_TABLE_CELLS, placeTableCells} from 'src/wysiwyg/utils/table/matrix/rows';
import {normalizeTableMatrix} from 'src/wysiwyg/utils/table/matrix/source';
import {
    createTableRows,
    createTableSnapshot,
    readTableStructure,
} from 'src/wysiwyg/utils/table/matrix/structure';
import type {
    MatrixSliceResult,
    TableBuildInput,
    TableClipboard,
    TableMatrixAdapter,
    TableMatrixCellInput,
    TableMatrixSnapshot,
    TableMatrixSource,
} from 'src/wysiwyg/utils/table/matrix/types';

import {CELL_BACKGROUNDS, YfmTableAttr, YfmTableNode} from './YfmTableSpecs/const';
import {getCellAttrs, getTableAttrs} from './YfmTableSpecs/dom';
import {createYfmTableGeometry, hasSupportedYfmTableSize, readYfmSpan} from './geometry';
import {
    countYfmHeaderRows,
    normalizeYfmCellAttrs,
    serializeYfmCell,
    writeYfmCellAttrs,
    yfmHeaderRows,
} from './matrix-html';

export const yfmTableClipboard = {
    readSlice,
    writeHtml(table, source) {
        const headerRows = countYfmHeaderRows(source);
        if (headerRows) table.setAttribute(YfmTableAttr.HeaderRows, String(headerRows));
    },
    cellToHTML: serializeYfmCell,
} satisfies TableClipboard;

export const yfmTableMatrix: TableMatrixAdapter = {
    read(table) {
        return yfmHeaderRows(table) === null
            ? null
            : readTableStructure(table, table.type.schema.nodes[YfmTableNode.Row]);
    },
    cell: createCellSpec,
    buildTable,
    clipboard: yfmTableClipboard,
};

function readSlice(slice: Slice): MatrixSliceResult {
    const table = slice.content.firstChild;
    if (
        slice.openStart !== 0 ||
        slice.openEnd !== 0 ||
        slice.content.childCount !== 1 ||
        table?.type.name !== YfmTableNode.Table
    )
        return null;
    const repaired = repairTableNode(table);
    const source = repaired && fitRows(repaired);
    return source && yfmTableMatrix.read(source.table) ? source : 'invalid';
}

function createCellSpec(schema: Schema, input: TableMatrixCellInput) {
    const type = schema.nodes[YfmTableNode.Cell];
    if (!type) return null;
    const native = input.origin.table.type === schema.nodes[YfmTableNode.Table];
    const attrs = native ? normalizeYfmCellAttrs(input.source.node) : getCellAttrs(input.html);
    if (input.target) {
        const target = readNativeCellFormatting(input.target.cell);
        const source = native ? readNativeCellFormatting(input.source.node) : attrs;
        attrs[YfmTableAttr.CellHAlign] =
            source[YfmTableAttr.CellHAlign] ?? target[YfmTableAttr.CellHAlign];
        attrs[YfmTableAttr.CellVAlign] =
            source[YfmTableAttr.CellVAlign] ?? target[YfmTableAttr.CellVAlign];
        attrs[YfmTableAttr.CellBg] =
            source[YfmTableAttr.CellBg] ??
            target[YfmTableAttr.CellBg] ??
            normalizeYfmCellAttrs(input.target.cell)[YfmTableAttr.CellBg];
    }
    const {rect} = input;
    return {
        type,
        attrs: {
            ...attrs,
            [YfmTableAttr.Colspan]: spanAttribute(
                rect.right - rect.left,
                input.target?.cell.attrs[YfmTableAttr.Colspan],
            ),
            [YfmTableAttr.Rowspan]: spanAttribute(
                rect.bottom - rect.top,
                input.target?.cell.attrs[YfmTableAttr.Rowspan],
            ),
        },
        marks: native ? input.source.node.marks : undefined,
    };
}

function readNativeCellFormatting(node: Node) {
    const cell = document.createElement('td');
    writeYfmCellAttrs(cell, node);
    return getCellAttrs(cell);
}

function buildTable(schema: Schema, {rows, origin}: TableBuildInput): TableMatrixSnapshot | null {
    const original =
        origin.table.type === schema.nodes[YfmTableNode.Table] ? origin.table : undefined;
    const headerRows = original
        ? countYfmHeaderRows(origin)
        : getTableAttrs(origin.html)[YfmTableAttr.HeaderRows];
    if (headerRows === null || !rows.length || headerRows > rows.length) return null;
    const tableType = schema.nodes[YfmTableNode.Table];
    const bodyType = schema.nodes[YfmTableNode.Body];
    const rowType = schema.nodes[YfmTableNode.Row];
    if (!tableType || !bodyType || !rowType) return null;
    const body = original?.firstChild;
    const rowNodes = createTableRows(
        rowType,
        rows,
        origin.rows.map((index) => body?.maybeChild(index) ?? undefined),
    );
    if (!rowNodes) return null;
    const table = tableType.create(
        {...original?.attrs, [YfmTableAttr.HeaderRows]: headerRows},
        bodyType.create(body?.attrs, rowNodes, body?.marks),
        original?.marks,
    );
    return createTableSnapshot(createYfmTableGeometry(table));
}

function spanAttribute(span: number, original: unknown): unknown {
    if (Number(original ?? 1) === span) return original ?? null;
    return span > 1 ? String(span) : null;
}

function repairTableNode(node: Node): Node | null {
    if (node.childCount !== 1) return null;
    const body = node.child(0);
    if (body.type.name !== YfmTableNode.Body || !body.childCount) return null;
    const repaired = repairTableContent(body);
    if (!repaired) return null;
    const headerRows = Math.max(
        0,
        Math.min(repaired.childCount, Math.floor(Number(node.attrs[YfmTableAttr.HeaderRows])) || 0),
    );
    if (headerRows === node.attrs[YfmTableAttr.HeaderRows])
        return repaired === body ? node : node.copy(Fragment.from(repaired));
    const attrs = {...node.attrs, [YfmTableAttr.HeaderRows]: headerRows};
    return node.type.create(attrs, repaired, node.marks);
}

function fitRows(original: Node): TableMatrixSource | null {
    let table = original;
    const body = table.child(0);
    const rows = body.content.content.map((row) => row.content.content);
    let grid = placeTableCells(rows, cellSpans);
    if (grid && !hasSupportedYfmTableSize(table)) return null;
    const occupied = rows.map((row) => (grid ? 0 : row.length));
    for (const {rect} of grid?.cells ?? []) {
        for (let row = rect.top; row < rect.bottom; row++) {
            occupied[row] += rect.right - rect.left;
        }
    }
    const width = occupied.reduce((max, value) => Math.max(max, value), 1);
    const missing = occupied.reduce((sum, value) => sum + (width - value), 0);
    if (!Number.isSafeInteger(missing) || missing > MAX_ADDED_TABLE_CELLS) return null;
    const cellType = table.type.schema.nodes[YfmTableNode.Cell];
    if (!grid || missing) {
        const repaired: Node[] = [];
        for (const [index, row] of rows.entries()) {
            const cells = grid ? [...row] : row.map(removeSpans);
            for (let column = occupied[index]; column < width; column++) {
                const cell = cellType.createAndFill();
                if (!cell) return null;
                cells.push(cell);
            }
            rows[index] = cells;
            repaired.push(body.child(index).copy(Fragment.from(cells)));
        }
        table = table.copy(Fragment.from(body.copy(Fragment.from(repaired))));
        grid = placeTableCells(rows, cellSpans);
        if (!grid || !hasSupportedYfmTableSize(table)) return null;
    }
    return normalizeTableMatrix({
        table,
        rows: rows.map((_, index) => index),
        width: grid.width,
        height: rows.length,
        cells: grid.cells.map(({cell, rect}) => ({
            rect,
            node:
                cell.type === cellType
                    ? cell
                    : cellType.create(cell.attrs, cell.content, cell.marks),
        })),
    });
}

function repairTableContent(original: Node): Node | null {
    let node = original;
    if (node.type.name === YfmTableNode.Table) {
        const repaired = repairTableNode(node);
        if (!repaired) return null;
        const matrix = fitRows(repaired);
        if (matrix) return matrix.table;
        try {
            // The outer grid can keep this table as cell content.
            repaired.check();
            return repaired;
        } catch {
            return null;
        }
    }
    if (node.type.name === YfmTableNode.Cell) {
        const bg = node.attrs[YfmTableAttr.CellBg];
        const attrs =
            bg === null || CELL_BACKGROUNDS.includes(bg)
                ? node.attrs
                : {...node.attrs, [YfmTableAttr.CellBg]: null};
        if (!node.content.size) return node.type.createAndFill(attrs, undefined, node.marks);
        if (attrs !== node.attrs) node = node.type.create(attrs, node.content, node.marks);
    }
    if (!node.content.size || node.inlineContent) return node;
    const children: Node[] = [];
    let changed = false;
    for (let index = 0; index < node.childCount; index++) {
        const child = node.child(index);
        const repaired = repairTableContent(child);
        if (!repaired) return null;
        children.push(repaired);
        if (repaired !== child) changed = true;
    }
    return changed ? node.copy(Fragment.from(children)) : node;
}

function cellSpans(node: Node) {
    return {
        rowspan: readYfmSpan(node.attrs[YfmTableAttr.Rowspan]),
        colspan: readYfmSpan(node.attrs[YfmTableAttr.Colspan]),
    };
}

function removeSpans(cell: Node): Node {
    const attrs = {...cell.attrs, [YfmTableAttr.Rowspan]: null, [YfmTableAttr.Colspan]: null};
    return cell.type.create(attrs, cell.content, cell.marks);
}
