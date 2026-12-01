import type {Node, Schema} from 'prosemirror-model';

import {countHtmlHeaderRows} from 'src/table-utils/html';
import {
    createTableRows,
    createTableSnapshot,
    readTableStructure,
} from 'src/table-utils/matrix/structure';
import type {
    TableBuildInput,
    TableClipboard,
    TableMatrixAdapter,
    TableMatrixCellInput,
    TableMatrixSnapshot,
} from 'src/table-utils/matrix/types';

import {TableAttrs, TableNode} from './const';
import {createMarkdownTableGeometry} from './geometry';
import {
    countMarkdownHeaderRows,
    normalizeMarkdownAlignment,
    serializeMarkdownCell,
} from './matrix-html';
import {markdownSourceSlice, readMarkdownSlice} from './matrix-paste';

export const markdownTableClipboard: TableClipboard = {
    readSlice: readMarkdownSlice,
    sourceSlice: markdownSourceSlice,
    cellToHTML: serializeMarkdownCell,
};

export const markdownTableMatrix: TableMatrixAdapter = {
    read(table) {
        return readTableStructure(table, table.type.schema.nodes[TableNode.Row]);
    },
    cell: createCellSpec,
    buildTable,
    clipboard: markdownTableClipboard,
};

function createCellSpec(schema: Schema, input: TableMatrixCellInput) {
    const {rect, target, source, origin} = input;
    if (rect.bottom - rect.top !== 1 || rect.right - rect.left !== 1) return null;
    const native = origin.table.type === schema.nodes[TableNode.Table];
    let header = rect.top === 0;
    if (!target) {
        header = native
            ? source.node.type === schema.nodes[TableNode.HeaderCell]
            : input.html.tagName === 'TH';
    }
    const type = schema.nodes[header ? TableNode.HeaderCell : TableNode.DataCell];
    if (!type) return null;
    const sourceAlign = native
        ? source.node.attrs[TableAttrs.CellAlign]
        : input.html.style.textAlign || input.html.getAttribute('align');
    const align = normalizeMarkdownAlignment(
        target?.cell.attrs[TableAttrs.CellAlign] ?? sourceAlign,
    );
    return {
        type,
        attrs: {...(native ? source.node.attrs : {}), [TableAttrs.CellAlign]: align},
        marks: native ? source.node.marks : undefined,
    };
}

function buildTable(
    schema: Schema,
    {rows, origin, operation}: TableBuildInput,
): TableMatrixSnapshot | null {
    const updating = operation === 'update';
    const nativeTable =
        origin.table.type === schema.nodes[TableNode.Table] ? origin.table : undefined;
    const headerRows = nativeTable
        ? countMarkdownHeaderRows(origin)
        : countHtmlHeaderRows(origin.html);
    if (headerRows === null || !rows.length || headerRows > 1 || !rows[0].length) return null;
    const effectiveHeaderRows = updating ? 1 : headerRows;
    const types = Object.fromEntries(
        Object.values(TableNode).map((name) => [name, schema.nodes[name]]),
    );
    if (Object.values(types).some((type) => !type)) return null;
    const width = rows[0].length;
    const normalizedCells: Node[][] = [];
    for (const [index, cells] of rows.entries()) {
        if (cells.length !== width) return null;
        const cellType =
            types[index < effectiveHeaderRows ? TableNode.HeaderCell : TableNode.DataCell];
        if (cells.some((cell) => !cellType.validContent(cell.content))) return null;
        normalizedCells.push(
            cells.map((cell, column) => {
                const align = normalizeMarkdownAlignment(
                    (updating ? cell : rows[0][column]).attrs[TableAttrs.CellAlign],
                );
                return cell.type === cellType && cell.attrs[TableAttrs.CellAlign] === align
                    ? cell
                    : cellType.create(
                          {...cell.attrs, [TableAttrs.CellAlign]: align},
                          cell.content,
                          cell.marks,
                      );
            }),
        );
    }
    const sourceRows: Node[] = [];
    nativeTable?.forEach((section) => section.forEach((row) => sourceRows.push(row)));
    const rowNodes = createTableRows(
        types[TableNode.Row],
        normalizedCells,
        origin.rows.map((index) => sourceRows[index]),
    );
    if (!rowNodes) return null;
    if (!effectiveHeaderRows) rowNodes.unshift(emptyRow(schema, width, true, normalizedCells[0]));
    if (rowNodes.length === 1) rowNodes.push(emptyRow(schema, width, false, normalizedCells[0]));
    const head = nativeTable?.child(0);
    const body = nativeTable?.child(1);
    const table = types[TableNode.Table].create(
        nativeTable?.attrs,
        [
            types[TableNode.Head].create(head?.attrs, rowNodes[0], head?.marks),
            types[TableNode.Body].create(body?.attrs, rowNodes.slice(1), body?.marks),
        ],
        nativeTable?.marks,
    );
    const top = effectiveHeaderRows ? 0 : 1;
    return createTableSnapshot(createMarkdownTableGeometry(table), {
        top,
        left: 0,
        bottom: top + rows.length,
        right: width,
    });
}

function emptyRow(schema: Schema, width: number, header: boolean, cells: readonly Node[]): Node {
    return schema.nodes[TableNode.Row].create(
        null,
        Array.from({length: width}, (_, index) =>
            schema.nodes[header ? TableNode.HeaderCell : TableNode.DataCell].create({
                [TableAttrs.CellAlign]: cells[index].attrs[TableAttrs.CellAlign],
            }),
        ),
    );
}
