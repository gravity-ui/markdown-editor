import {Fragment, type Node, type NodeType, type Schema, Slice} from 'prosemirror-model';

import {MAX_ADDED_TABLE_CELLS} from 'src/wysiwyg/utils/table/matrix/rows';
import {getMatrixSliceOrigin} from 'src/wysiwyg/utils/table/matrix/slice';
import type {
    MatrixSliceResult,
    TableMatrixCell,
    TableMatrixSource,
} from 'src/wysiwyg/utils/table/matrix/types';

import {TableAttrs, TableNode} from './const';
import {countMarkdownHeaderRows, normalizeMarkdownAlignment} from './matrix-html';

export function readMarkdownSlice(slice: Slice): MatrixSliceResult {
    const first = slice.content.firstChild;
    if (!first) return null;
    const table = first.type.name === TableNode.Table ? first : null;
    const content = table?.content ?? slice.content;
    const rows: Node[] = [];
    for (let index = 0; index < content.childCount; index++) {
        const node = content.child(index);
        if (node.type.name === TableNode.Row) rows.push(node);
        else if (node.type.name === TableNode.Head || node.type.name === TableNode.Body)
            node.forEach((child) => rows.push(child));
        else return table ? 'invalid' : null;
    }
    if (!rows.length || rows.some((row) => row.type.name !== TableNode.Row)) return 'invalid';
    return matrixFromMarkdownRows(rows, first.type.schema, slice);
}

export function markdownSourceSlice(schema: Schema, source: TableMatrixSource): Slice | null {
    const rowType = schema.nodes[TableNode.Row];
    const bodyType = schema.nodes[TableNode.Body];
    const headerRows = countMarkdownHeaderRows(source);
    if (!rowType || !bodyType || headerRows === null) return null;
    const rows: Node[][] = Array.from({length: source.height}, () => []);
    for (const cell of source.cells) {
        const type =
            schema.nodes[cell.rect.top < headerRows ? TableNode.HeaderCell : TableNode.DataCell];
        if (!type || !cell.node.inlineContent || !type.validContent(cell.node.content)) return null;
        rows[cell.rect.top].push(createMarkdownCell(type, cell.node));
    }
    if (rows.some((row) => row.length !== source.width)) return null;
    const original = source.table;
    const sourceRows: Node[] = [];
    original.forEach((section) => section.forEach((row) => sourceRows.push(row)));
    const rowNodes = rows.map((cells, index) => {
        const previous = sourceRows[source.rows[index]];
        return rowType.create(previous?.attrs, cells, previous?.marks);
    });
    const body = original.child(1);
    const bodyNode = (children: Node[]) => bodyType.create(body.attrs, children, body.marks);
    if (headerRows === 1 && rowNodes.length > 1) {
        const previousHead = original.child(0);
        const head = schema.nodes[TableNode.Head]?.create(
            previousHead.attrs,
            rowNodes[0],
            previousHead.marks,
        );
        const tableType = schema.nodes[TableNode.Table];
        if (!head || !tableType) return null;
        const table = tableType.create(
            original.attrs,
            [head, bodyNode(rowNodes.slice(1))],
            original.marks,
        );
        return new Slice(Fragment.from(table), 0, 0);
    }
    return new Slice(Fragment.from(bodyNode(rowNodes)), 0, 0);
}

export function createMarkdownCell(
    type: NodeType,
    source: Node | null,
    align: unknown = source?.attrs[TableAttrs.CellAlign],
): Node {
    return type.create(
        {...source?.attrs, [TableAttrs.CellAlign]: normalizeMarkdownAlignment(align)},
        source?.content,
        source?.marks,
    );
}

function matrixFromMarkdownRows(rows: Node[], schema: Schema, source: Slice): MatrixSliceResult {
    const width = rows.reduce((max, row) => Math.max(max, row.childCount), 1);
    if (
        width * rows.length - rows.reduce((count, row) => count + row.childCount, 0) >
        MAX_ADDED_TABLE_CELLS
    )
        return 'invalid';
    let header = rows[0].childCount > 0;
    rows[0].forEach((cell) => {
        if (cell.type.name !== TableNode.HeaderCell) header = false;
    });
    const cells: TableMatrixCell[] = [];
    const sourceRows: Node[] = [];
    for (const [top, row] of rows.entries()) {
        const rowCells: Node[] = [];
        for (let left = 0; left < width; left++) {
            const cell = row.maybeChild(left);
            if (
                cell &&
                cell.type.name !== TableNode.HeaderCell &&
                cell.type.name !== TableNode.DataCell
            )
                return 'invalid';
            const type =
                cell?.type ??
                schema.nodes[header && top === 0 ? TableNode.HeaderCell : TableNode.DataCell];
            const node = createMarkdownCell(type, cell);
            rowCells.push(node);
            cells.push({rect: {top, left, bottom: top + 1, right: left + 1}, node});
        }
        sourceRows.push(row.copy(Fragment.from(rowCells)));
    }
    const emptyRow = (head: boolean) =>
        schema.nodes[TableNode.Row].create(
            null,
            Array.from({length: width}, () =>
                schema.nodes[head ? TableNode.HeaderCell : TableNode.DataCell].create(),
            ),
        );
    const bodyRows = header ? sourceRows.slice(1) : sourceRows;
    if (!bodyRows.length) bodyRows.push(emptyRow(false));
    const nativeTable = createSourceTable(
        schema,
        source,
        header ? sourceRows[0] : emptyRow(true),
        bodyRows,
    );
    return {
        table: nativeTable,
        rows: rows.map((_, index) => index + (header ? 0 : 1)),
        width,
        height: rows.length,
        cells,
    };
}

function createSourceTable(schema: Schema, source: Slice, header: Node, bodyRows: Node[]): Node {
    const first = source.content.firstChild;
    const table = first?.type.name === TableNode.Table ? first : null;
    const origin = table ?? getMatrixSliceOrigin(source);
    const original = origin?.type === schema.nodes[TableNode.Table] ? origin : null;
    const sections = table?.content ?? source.content;
    let head: Node | undefined;
    let body: Node | undefined;
    sections.forEach((node) => {
        if (node.type.name === TableNode.Head) head = node;
        if (node.type.name === TableNode.Body) body = node;
    });
    return schema.nodes[TableNode.Table].create(
        original?.attrs,
        [
            schema.nodes[TableNode.Head].create(head?.attrs, header, head?.marks),
            schema.nodes[TableNode.Body].create(body?.attrs, bodyRows, body?.marks),
        ],
        original?.marks,
    );
}
