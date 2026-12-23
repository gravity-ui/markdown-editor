import {type Attrs, Fragment, type Node, type NodeType} from 'prosemirror-model';

import {type TableGeometryFactory, createTableGeometry} from '../cell-selection/geometry';
import {contains, hasCompleteTableGrid} from '../cell-selection/rect';

import {placeTableCells} from './rows';
import {createTableRows, createTableSnapshot} from './structure';
import type {TableMatrixAdapter, TableMatrixCellInput, TableRange} from './types';

export type TableAdapterOptions = {
    /** Table node name. */
    table: string;
    /** Optional body node name. Without it, rows are direct children of the table. */
    body?: string;
    /** Row node name. Rows must be direct children of the table or body. */
    row: string;
    /** Cell node name. Cells must be direct children of rows. */
    cell: string;
};

export function createTableAdapter(options: TableAdapterOptions): {
    tableGeometry: TableGeometryFactory;
    tableMatrix: TableMatrixAdapter;
} {
    const geometry = createGeometryReader(options);
    const matrix: TableMatrixAdapter = {
        read(table) {
            const container = rowContainer(table, options);
            if (!container || !geometry(table)) return null;
            const rows: TableRange[] = [];
            container.forEach((row, offset) => {
                const from = offset + (options.body ? 2 : 1);
                rows.push({from, to: from + row.nodeSize});
            });
            return {rows};
        },
        cell(schema, input) {
            const type = schema.nodes[options.cell];
            if (!type) return null;
            const attrs = cellAttrs(type, input);
            return (
                attrs && {
                    type,
                    attrs,
                    marks: input.source.node.type === type ? input.source.node.marks : undefined,
                }
            );
        },
        buildTable(schema, {rows, origin}) {
            const tableType = schema.nodes[options.table];
            const rowType = schema.nodes[options.row];
            if (!tableType || !rowType || !rows.length) return null;
            if (origin.table.type !== tableType) return null;
            const source = origin.table;
            const sourceRows = rowContainer(source, options);
            if (!sourceRows) return null;
            const rowNodes = createTableRows(
                rowType,
                rows,
                origin.rows.map((index) => sourceRows.maybeChild(index) ?? undefined),
            );
            if (!rowNodes) return null;
            let content = Fragment.from(rowNodes);
            if (options.body) {
                const bodyType = schema.nodes[options.body];
                if (!bodyType?.validContent(content)) return null;
                content = Fragment.from(
                    bodyType.create(sourceRows.attrs, content, sourceRows.marks),
                );
            }
            if (!tableType.validContent(content)) return null;
            const table = tableType.create(source.attrs, content, source.marks);
            return createTableSnapshot(geometry(table));
        },
    };
    return {tableGeometry: geometry, tableMatrix: matrix};
}

function createGeometryReader(options: TableAdapterOptions): TableGeometryFactory {
    const cache = new WeakMap<Node, ReturnType<TableGeometryFactory>>();
    return (table) => {
        const cached = cache.get(table);
        if (cached) return cached;
        const container = rowContainer(table, options);
        if (!container?.childCount) return null;
        const rows: {node: Node; offset: number}[][] = [];
        let valid = true;
        container.forEach((row, rowOffset) => {
            if (row.type.name !== options.row) valid = false;
            const cells: {node: Node; offset: number}[] = [];
            row.forEach((node, offset) => {
                if (node.type.name !== options.cell) valid = false;
                cells.push({node, offset: rowOffset + offset + (options.body ? 3 : 2)});
            });
            rows.push(cells);
        });
        if (!valid) return null;
        const placed = placeTableCells(rows, ({node}) => ({
            rowspan: Number(node.attrs.rowspan ?? 1),
            colspan: Number(node.attrs.colspan ?? 1),
        }));
        if (!placed || !placed.width || placed.width * rows.length > 1_000_000) return null;
        const cells = placed.cells.map(({cell, rect}) => ({...cell, rect}));
        if (!hasCompleteTableGrid(cells, placed.width, rows.length)) return null;
        const result = createTableGeometry(table, placed.width, rows.length, cells, (rect) => {
            const selected: Node[][] = Array.from({length: rect.bottom - rect.top}, () => []);
            for (const cell of cells) {
                if (contains(rect, cell.rect)) selected[cell.rect.top - rect.top].push(cell.node);
            }
            const selectedRows = selected.map((nodes, index) =>
                container.child(rect.top + index).copy(Fragment.from(nodes)),
            );
            const copy = container.copy(Fragment.from(selectedRows));
            return container === table ? copy : table.copy(Fragment.from(copy));
        });
        cache.set(table, result);
        return result;
    };
}

function rowContainer(table: Node, options: TableAdapterOptions): Node | null {
    if (table.type.name !== options.table) return null;
    if (!options.body) return table;
    return table.childCount === 1 && table.firstChild?.type.name === options.body
        ? table.firstChild
        : null;
}

function cellAttrs(type: NodeType, input: TableMatrixCellInput): Attrs | null {
    const {node} = input.source;
    const sameType = node.type === type;
    const attrs = {...(sameType ? node.attrs : readCellAttrs(type, input))};
    for (const [name, span] of [
        ['rowspan', input.rect.bottom - input.rect.top],
        ['colspan', input.rect.right - input.rect.left],
    ] as const) {
        const declared = type.spec.attrs?.[name];
        if (declared) {
            if (!sameType || Number(attrs[name] ?? 1) !== span) attrs[name] = span;
        } else if (span !== 1) return null;
    }
    return attrs;
}

function readCellAttrs(type: NodeType, input: TableMatrixCellInput): Attrs {
    const rules = [...(type.spec.parseDOM ?? [])].sort(
        (a, b) => (b.priority ?? 50) - (a.priority ?? 50),
    );
    for (const rule of rules) {
        if (
            rule.context ||
            rule.ignore ||
            rule.skip ||
            rule.closeParent ||
            rule.mark ||
            (rule.node && rule.node !== type.name)
        )
            continue;
        const element = input.html;
        if (
            (rule.namespace !== undefined && rule.namespace !== element.namespaceURI) ||
            !element.matches(rule.tag)
        )
            continue;
        const attrs = rule.getAttrs ? rule.getAttrs(element) : rule.attrs;
        if (attrs !== false) return attrs ?? {};
    }
    return {};
}
