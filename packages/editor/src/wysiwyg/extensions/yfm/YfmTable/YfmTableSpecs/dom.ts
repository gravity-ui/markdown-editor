import {countHtmlHeaderRows} from 'src/wysiwyg/utils/table/html';

import {
    CELL_ALIGNMENTS,
    CELL_BACKGROUNDS,
    CSS_BACKGROUND_ALIASES,
    type CellBackground,
    YfmTableAttr,
} from './const';
import {getCellAlignmentAxes, getLegacyCellAlignment} from './utils';

export function getTableAttrs(dom: HTMLElement) {
    const attr = dom.getAttribute(YfmTableAttr.HeaderRows);
    const {rows} = dom as HTMLTableElement;
    if (attr !== null) {
        const count = Math.min(rows.length, Math.max(0, parseInt(attr, 10) || 0));
        return {[YfmTableAttr.HeaderRows]: count};
    }

    return {[YfmTableAttr.HeaderRows]: countHtmlHeaderRows(dom as HTMLTableElement)};
}

export function getCellAttrs(dom: HTMLElement) {
    const cell = dom as HTMLTableCellElement;
    const nativeAlign = cell.getAttribute(YfmTableAttr.CellAlign);
    const native = getCellAlignmentAxes({
        [YfmTableAttr.CellAlign]: isSupportedValue(nativeAlign, CELL_ALIGNMENTS)
            ? nativeAlign
            : null,
        [YfmTableAttr.CellHAlign]: cell.getAttribute(YfmTableAttr.CellHAlign),
        [YfmTableAttr.CellVAlign]: cell.getAttribute(YfmTableAttr.CellVAlign),
    });
    const legacy = [
        cell.getAttribute('align')?.trim().toLowerCase(),
        cell.getAttribute('cell-align')?.trim().toLowerCase(),
        ...cell.classList,
    ].find((value) => isSupportedValue(value ?? null, CELL_ALIGNMENTS));
    const {halign, valign} = getCellAlignmentAxes(
        {
            [YfmTableAttr.CellHAlign]: native.halign ?? readHorizontalAlign(cell),
            [YfmTableAttr.CellVAlign]: native.valign ?? readVerticalAlign(cell),
        },
        getLegacyCellAlignment(legacy),
    );
    return {
        [YfmTableAttr.Colspan]: cell.hasAttribute(YfmTableAttr.Colspan)
            ? String(cell.colSpan)
            : null,
        [YfmTableAttr.Rowspan]: getRowSpan(cell),
        [YfmTableAttr.CellHAlign]: halign ?? null,
        [YfmTableAttr.CellVAlign]: valign ?? null,
        [YfmTableAttr.CellBg]: getCellBackground(cell),
    };
}

export function getCellBackgroundClass(bg: string | null | undefined) {
    return bg && !/[\t\n\f\r ]/.test(bg) ? `cell-bg-${bg}` : null;
}

function getRowSpan(cell: HTMLTableCellElement): string | null {
    if (!cell.hasAttribute(YfmTableAttr.Rowspan)) return null;

    const row = cell.closest('tr');
    const group = row?.closest<HTMLTableSectionElement>('thead, tbody, tfoot');
    const span = cell.rowSpan;
    if (!row || !group || row.parentElement !== group) return String(span || 1);

    const remaining = group.rows.length - row.sectionRowIndex;
    return String(span === 0 ? remaining : Math.min(span, remaining));
}

function readHorizontalAlign(cell: HTMLElement) {
    const value =
        cell.style.textAlign || cell.getAttribute('align') || cell.getAttribute('cell-align');
    const align = value?.trim().toLowerCase();
    if (align === 'left') return 'start';
    if (align === 'right') return 'end';
    return align ?? null;
}

function readVerticalAlign(cell: HTMLElement) {
    const value = cell.style.verticalAlign || cell.getAttribute('valign');
    const align = value?.trim().toLowerCase();
    return align === 'middle' ? 'center' : (align ?? null);
}

function getCellBackground(dom: HTMLElement): CellBackground | null {
    const native = dom.getAttribute(YfmTableAttr.CellBg);
    if (isSupportedValue(native, CELL_BACKGROUNDS)) return native;

    let css = dom.style.backgroundColor;
    if (!css) {
        const legacy = dom.getAttribute('bgcolor');
        if (!legacy) return null;
        const {style} = dom.ownerDocument.createElement('span');
        style.backgroundColor = legacy;
        css = style.backgroundColor;
    }
    return (
        CSS_BACKGROUND_ALIASES.get(css) ?? (isSupportedValue(css, CELL_BACKGROUNDS) ? css : null)
    );
}

function isSupportedValue<T extends string>(
    value: string | null,
    supported: readonly T[],
): value is T {
    const values: readonly (string | null)[] = supported;
    return values.includes(value);
}
