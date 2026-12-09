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
    const headers = yfmHeaderRows(source.table);
    if (headers === null) throw new RangeError('Invalid table cell');
    const element = document.createElement(source.rows[cell.rect.top] < headers ? 'th' : 'td');
    writeYfmCellAttrs(element, cell.node);
    return element;
}

export function writeYfmCellAttrs(element: HTMLTableCellElement, node: Node): void {
    const {[YfmTableAttr.CellAlign]: align, [YfmTableAttr.CellBg]: background} =
        normalizeYfmCellAttrs(node);
    if (align) {
        element.setAttribute(YfmTableAttr.CellAlign, align);
        const match = /^cell-align-(top|middle|bottom)-(left|center|right)$/.exec(align);
        if (align === 'cell-align-center') {
            element.style.setProperty('text-align', 'center');
            element.style.setProperty('vertical-align', 'middle');
        } else if (match) {
            element.style.setProperty('text-align', match[2]);
            element.style.setProperty('vertical-align', match[1]);
        } else if (/^(left|center|right)$/.test(align)) {
            element.style.setProperty('text-align', align);
        }
    }
    if (background) {
        element.setAttribute(YfmTableAttr.CellBg, background);
        element.style.setProperty('background-color', background);
    }
}

export function mergeCellStyles(
    target: HTMLElement,
    source: HTMLTableCellElement,
): HTMLTableCellElement {
    const result = source.cloneNode(false) as HTMLTableCellElement;
    result.removeAttribute('style');
    for (const element of [target, source]) {
        for (const [attribute, property] of [
            ['align', 'text-align'],
            ['valign', 'vertical-align'],
            ['bgcolor', 'background-color'],
        ]) {
            const value = element.getAttribute(attribute);
            if (value) result.style.setProperty(property, value);
        }
        for (const property of Array.from(element.style))
            result.style.setProperty(
                property,
                element.style.getPropertyValue(property),
                element.style.getPropertyPriority(property),
            );
    }
    return result;
}
