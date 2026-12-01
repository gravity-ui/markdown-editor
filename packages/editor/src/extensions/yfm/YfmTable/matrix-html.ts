import type {Node} from 'prosemirror-model';

import type {
    TableMatrixCell,
    TableMatrixOrigin,
    TableMatrixSource,
} from 'src/table-utils/matrix/types';

import {YfmTableAttr} from './YfmTableSpecs/const';

export function normalizeYfmCellAttrs(node: Node) {
    const align = node.attrs[YfmTableAttr.CellAlign];
    const background = node.attrs[YfmTableAttr.CellBg];
    return {
        ...node.attrs,
        [YfmTableAttr.CellAlign]: typeof align === 'string' ? align : null,
        [YfmTableAttr.CellBg]: typeof background === 'string' ? background : null,
    };
}

export function yfmHeaderRows(table: Node): number | null {
    const count = table.attrs[YfmTableAttr.HeaderRows];
    if (typeof count !== 'number' && (typeof count !== 'string' || !/^\d+$/.test(count)))
        return null;
    const value = Number(count);
    return Number.isSafeInteger(value) && value >= 0 && value <= (table.firstChild?.childCount ?? 0)
        ? value
        : null;
}

export function countYfmHeaderRows(origin: TableMatrixOrigin): number | null {
    const count = yfmHeaderRows(origin.table);
    if (count === null || origin.rows.some((row) => !Number.isSafeInteger(row) || row < 0))
        return null;
    return origin.rows.filter((row) => row < count).length;
}

export function serializeYfmCell(
    source: TableMatrixSource,
    cell: TableMatrixCell,
): HTMLTableCellElement {
    const {[YfmTableAttr.CellAlign]: align, [YfmTableAttr.CellBg]: background} =
        normalizeYfmCellAttrs(cell.node);
    const headers = yfmHeaderRows(source.table);
    if (headers === null) throw new RangeError('Invalid table cell');
    const element = document.createElement(source.rows[cell.rect.top] < headers ? 'th' : 'td');
    if (align) {
        element.setAttribute(YfmTableAttr.CellAlign, align);
        const match = /^cell-align-(top|middle|bottom)-(left|center|right)$/.exec(align);
        if (align === 'cell-align-center') {
            element.style.textAlign = 'center';
            element.style.verticalAlign = 'middle';
        } else if (match) {
            element.style.textAlign = match[2];
            element.style.verticalAlign = match[1];
        } else if (/^(left|center|right)$/.test(align)) {
            element.style.textAlign = align;
        }
    }
    if (background) {
        element.setAttribute(YfmTableAttr.CellBg, background);
        element.style.backgroundColor = background;
    }
    return element;
}
