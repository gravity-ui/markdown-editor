import type {
    TableMatrixCell,
    TableMatrixOrigin,
    TableMatrixSource,
} from 'src/wysiwyg/utils/table/matrix/types';

import {CellAlign, TableAttrs, TableNode} from './const';

export function normalizeMarkdownAlignment(value: unknown): CellAlign {
    return value === CellAlign.Center || value === CellAlign.Right ? value : CellAlign.Left;
}

export function readHtmlAlignment(cell: HTMLElement): CellAlign {
    const native = cell.dataset.halign;
    const align =
        native === 'start' || native === 'center' || native === 'end'
            ? native
            : cell.style.textAlign || cell.getAttribute('align');
    return align === 'end' ? CellAlign.Right : normalizeMarkdownAlignment(align);
}

export function countMarkdownHeaderRows(origin: TableMatrixOrigin): number | null {
    if (origin.rows.some((row) => !Number.isSafeInteger(row) || row < 0)) return null;
    return origin.table.firstChild?.type.name === TableNode.Head
        ? origin.rows.filter((row) => row === 0).length
        : 0;
}

export function serializeMarkdownCell(
    source: TableMatrixSource,
    cell: TableMatrixCell,
): HTMLTableCellElement {
    const header =
        source.rows[cell.rect.top] === 0 && source.table.firstChild?.type.name === TableNode.Head;
    const element = document.createElement(header ? 'th' : 'td');
    element.style.textAlign = normalizeMarkdownAlignment(cell.node.attrs[TableAttrs.CellAlign]);
    return element;
}
