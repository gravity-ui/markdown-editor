import {Fragment, type Node} from 'prosemirror-model';

import {
    type CellRect,
    type MappedCell,
    type TableGeometry,
    createTableGeometry,
} from 'src/wysiwyg/utils/table/cell-selection/geometry';

import {TableAttrs, TableNode} from './const';

const cache = new WeakMap<Node, TableGeometry>();

export function createMarkdownTableGeometry(table: Node): TableGeometry | null {
    const cached = cache.get(table);
    if (cached) return cached;
    if (!isValidTable(table)) return null;

    const cells: MappedCell[] = [];
    let height = 0;
    let width = 0;
    let valid = true;
    table.forEach((section, sectionOffset) => {
        section.forEach((row, rowOffset) => {
            const top = height++;
            if (!width) width = row.childCount;
            if (row.type.name !== TableNode.Row || !width || row.childCount !== width)
                valid = false;
            row.forEach((cell, cellOffset, left) => {
                if (!isTableCell(cell)) valid = false;
                cells.push({
                    offset: 3 + sectionOffset + rowOffset + cellOffset,
                    node: cell,
                    rect: {top, left, bottom: top + 1, right: left + 1},
                });
            });
        });
    });

    if (!valid) return null;

    const geometry = createTableGeometry(table, width, height, cells, (rect) =>
        copyRect(table, rect),
    );
    cache.set(table, geometry);

    return geometry;
}

function copyRect(table: Node, {top, left, bottom, right}: CellRect): Node {
    const head = table.child(0);
    const body = table.child(1);
    const copyRow = (row: Node) => row.copy(Fragment.from(row.content.content.slice(left, right)));
    const rows = body.content.content.slice(Math.max(0, top - 1), bottom - 1).map(copyRow);
    // Both sections need a row even if the selection covers only one section.
    const header = top === 0 ? copyRow(head.child(0)) : emptyRow(head.child(0), left, rows[0]);
    if (!rows.length) rows.push(emptyRow(body.child(0), left, header));
    return table.copy(
        Fragment.from([head.copy(Fragment.from(header)), body.copy(Fragment.from(rows))]),
    );
}

function emptyRow(template: Node, left: number, selected: Node): Node {
    const cells = selected.content.content.map((source, index) => {
        const cell = template.child(left + index);
        return cell.type.create({
            ...requiredAttrs(cell),
            [TableAttrs.CellAlign]: source.attrs[TableAttrs.CellAlign],
        });
    });
    return template.type.create(requiredAttrs(template), cells);
}

function requiredAttrs(node: Node) {
    return Object.fromEntries(
        Object.entries(node.type.spec.attrs ?? {})
            .filter(([, spec]) => !Object.hasOwn(spec, 'default'))
            .map(([name]) => [name, node.attrs[name]]),
    );
}

function isValidTable(table: Node): boolean {
    return (
        table.type.name === TableNode.Table &&
        table.childCount === 2 &&
        table.child(0).type.name === TableNode.Head &&
        table.child(1).type.name === TableNode.Body &&
        table.child(0).childCount === 1 &&
        table.child(1).childCount > 0
    );
}

function isTableCell(node: Node): boolean {
    return node.type.name === TableNode.HeaderCell || node.type.name === TableNode.DataCell;
}
