import {Fragment, type Node, type Schema, type Slice} from 'prosemirror-model';

import {
    MAX_ADDED_TABLE_CELLS,
    type TableMatrixRowCell,
    matrixFromRows,
} from 'src/table-utils/matrix/rows';
import {
    createTableRows,
    createTableSnapshot,
    readTableStructure,
} from 'src/table-utils/matrix/structure';
import type {
    MatrixSliceResult,
    TableBuildInput,
    TableClipboard,
    TableMatrixAdapter,
    TableMatrixCellInput,
    TableMatrixSnapshot,
    TableMatrixSource,
} from 'src/table-utils/matrix/types';

import {YfmTableAttr, YfmTableNode} from './YfmTableSpecs/const';
import {getCellAttrs, getTableAttrs} from './YfmTableSpecs/dom';
import {createYfmTableGeometry, hasSupportedYfmTableSize, readYfmSpan} from './geometry';
import {
    countYfmHeaderRows,
    mergeCellStyles,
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
    const repaired = repairTable(table);
    if (!repaired || !yfmTableMatrix.read(repaired.node)) return 'invalid';
    return repaired.source ?? readTableSource(repaired.node) ?? 'invalid';
}

function createCellSpec(schema: Schema, input: TableMatrixCellInput) {
    const type = schema.nodes[YfmTableNode.Cell];
    if (!type) return null;
    const native = input.origin.table.type === schema.nodes[YfmTableNode.Table];
    const attrs = native ? normalizeYfmCellAttrs(input.source.node) : getCellAttrs(input.html);
    if (input.target) {
        const target = document.createElement('td');
        writeYfmCellAttrs(target, input.target.cell);
        const source = native ? document.createElement('td') : input.html;
        if (native) writeYfmCellAttrs(source, input.source.node);
        const merged = getCellAttrs(mergeCellStyles(target, source));
        attrs[YfmTableAttr.CellAlign] =
            merged[YfmTableAttr.CellAlign] ?? attrs[YfmTableAttr.CellAlign];
        attrs[YfmTableAttr.CellBg] =
            merged[YfmTableAttr.CellBg] ??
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

function repairTable(node: Node): {node: Node; source: TableMatrixSource | null} | null {
    if (node.childCount !== 1) return null;
    const body = node.child(0);
    if (body.type.name !== YfmTableNode.Body || !body.childCount) return null;
    const rows = repairTableContent(body);
    if (!rows) return null;
    let result = rows === body ? node : node.copy(Fragment.from(rows));
    const headerRows = Math.max(
        0,
        Math.min(rows.childCount, Math.floor(Number(node.attrs[YfmTableAttr.HeaderRows])) || 0),
    );
    if (result.attrs[YfmTableAttr.HeaderRows] !== headerRows)
        result = result.type.create(
            {...result.attrs, [YfmTableAttr.HeaderRows]: headerRows},
            result.content,
            result.marks,
        );
    const source = readTableSource(result);
    if (source && !hasSupportedYfmTableSize(result)) return null;
    if (!source) {
        let cellCount = 0;
        let width = 1;
        rows.forEach((row) => {
            cellCount += row.childCount;
            width = Math.max(width, row.childCount);
        });
        const addedCells = width * rows.childCount - cellCount;
        if (!Number.isSafeInteger(addedCells) || addedCells > MAX_ADDED_TABLE_CELLS) return null;
        const repairedRows: Node[] = [];
        rows.forEach((row) => {
            const cells: Node[] = [];
            row.forEach((cell) =>
                cells.push(
                    cell.type.create(
                        {...cell.attrs, [YfmTableAttr.Rowspan]: null, [YfmTableAttr.Colspan]: null},
                        cell.content,
                        cell.marks,
                    ),
                ),
            );
            while (cells.length < width)
                cells.push(node.type.schema.nodes[YfmTableNode.Cell].createAndFill()!);
            repairedRows.push(row.copy(Fragment.from(cells)));
        });
        result = result.copy(Fragment.from(rows.copy(Fragment.from(repairedRows))));
    }
    return {node: result, source};
}

function repairTableContent(node: Node): Node | null {
    if (node.type.name === YfmTableNode.Table) return repairTable(node)?.node ?? null;
    if (node.type.name === YfmTableNode.Cell && !node.content.size)
        return node.type.createAndFill(node.attrs, undefined, node.marks);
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

function readTableSource(table: Node): TableMatrixSource | null {
    const rows: TableMatrixRowCell[][] = [];
    table.firstChild?.forEach((row) => {
        const cells: TableMatrixRowCell[] = [];
        row.forEach((node) => {
            const cell =
                node.type.name === YfmTableNode.Cell
                    ? node
                    : table.type.schema.nodes[YfmTableNode.Cell].create(
                          node.attrs,
                          node.content,
                          node.marks,
                      );
            cells.push({
                node: cell,
                rowspan: readYfmSpan(node.attrs[YfmTableAttr.Rowspan]),
                colspan: readYfmSpan(node.attrs[YfmTableAttr.Colspan]),
            });
        });
        rows.push(cells);
    });
    return matrixFromRows(rows, {table, rows: rows.map((_, index) => index)});
}
