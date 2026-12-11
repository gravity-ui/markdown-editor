import type {Attrs} from 'prosemirror-model';

import {nodeTypeFactory} from 'src/wysiwyg/utils/schema';

import {
    CELL_HORIZONTAL_ALIGNMENTS,
    CELL_VERTICAL_ALIGNMENTS,
    YfmTableAttr,
    YfmTableNode,
} from './const';

type HorizontalAlign = (typeof CELL_HORIZONTAL_ALIGNMENTS)[number];
type VerticalAlign = (typeof CELL_VERTICAL_ALIGNMENTS)[number];

const legacyAlignmentAxes = new Map<string, readonly [HorizontalAlign, VerticalAlign]>([
    ['cell-align-top-left', ['start', 'top']],
    ['cell-align-top-center', ['center', 'top']],
    ['cell-align-top-right', ['end', 'top']],
    ['cell-align-center', ['center', 'center']],
    ['cell-align-bottom-left', ['start', 'bottom']],
    ['cell-align-bottom-center', ['center', 'bottom']],
    ['cell-align-bottom-right', ['end', 'bottom']],
    // The editor accepts these aliases when reading old documents. Transform ignores them.
    ['cell-align-middle-left', ['start', 'center']],
    ['cell-align-middle-center', ['center', 'center']],
    ['cell-align-middle-right', ['end', 'center']],
]);

export const yfmTableType = nodeTypeFactory(YfmTableNode.Table);
export const yfmTableBodyType = nodeTypeFactory(YfmTableNode.Body);
export const yfmTableRowType = nodeTypeFactory(YfmTableNode.Row);
export const yfmTableCellType = nodeTypeFactory(YfmTableNode.Cell);

export function getCellAlignmentAxes(
    attrs: Attrs,
    legacy = getLegacyCellAlignment(attrs[YfmTableAttr.CellAlign]) ?? null,
): {halign?: HorizontalAlign; valign?: VerticalAlign} {
    const horizontal = attrs[YfmTableAttr.CellHAlign];
    const vertical = attrs[YfmTableAttr.CellVAlign];
    return {
        halign: CELL_HORIZONTAL_ALIGNMENTS.includes(horizontal) ? horizontal : legacy?.[0],
        valign: CELL_VERTICAL_ALIGNMENTS.includes(vertical) ? vertical : legacy?.[1],
    };
}

export function getLegacyCellAlignment(value: string | null | undefined) {
    return value ? legacyAlignmentAxes.get(value) : undefined;
}
