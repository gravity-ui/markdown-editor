import type {Node} from 'prosemirror-model';
import type {Command} from 'prosemirror-state';

import {pType} from 'src/wysiwyg/extensions/base/specs';
import type {MappedCell} from 'src/wysiwyg/utils/table/cell-selection/geometry';
import {TableCellSelection} from 'src/wysiwyg/utils/table/cell-selection/selection';
import {TableDesc} from 'src/wysiwyg/utils/table/table-desc';

import {YfmTableAttr, YfmTableNode} from '../../../YfmTableSpecs/const';

import {applyRowChanges, rowOffsetAt} from './table-result';

const MAX_ADDED_CELLS = 10_000;
const INHERITED_CELL_ATTRS = new Set<string>([
    YfmTableAttr.CellBg,
    YfmTableAttr.CellAlign,
    YfmTableAttr.CellHAlign,
    YfmTableAttr.CellVAlign,
]);

export const splitSelectedCells: Command = (state, dispatch) => {
    const {selection} = state;
    if (!(selection instanceof TableCellSelection) || !canSplitSelection(selection)) return false;
    if (!dispatch) return true;

    const {geometry, rect, tablePos, $anchorCell, $headCell} = selection;
    const anchor = geometry.cellAtOffset($anchorCell.pos - tablePos)?.rect;
    const head = geometry.cellAtOffset($headCell.pos - tablePos)?.rect;
    if (!anchor || !head) return false;

    const desc = TableDesc.create(geometry.table);
    if (!desc) return false;
    const changes = splitRows(selection, desc, pType(state.schema).create());
    if (!changes) return false;
    const tr = state.tr;
    const result = applyRowChanges(tr, tablePos, desc, changes);
    const {top, bottom, left, right} = rect;
    const down = anchor.top <= head.top;
    const forward = anchor.left <= head.left;
    const first = result?.cellAt(down ? top : bottom - 1, forward ? left : right - 1);
    const last = result?.cellAt(down ? bottom - 1 : top, forward ? right - 1 : left);
    if (!first || !last) return false;
    tr.setSelection(
        TableCellSelection.create(tr.doc, tablePos + first.offset, tablePos + last.offset),
    );
    dispatch(tr);
    return true;
};

function canSplitSelection({geometry, rect, ranges}: TableCellSelection) {
    const {table} = geometry;
    if (table.type.name !== YfmTableNode.Table) return false;
    // After splitting, each grid position has its own cell.
    const area = (rect.bottom - rect.top) * (rect.right - rect.left);
    const addedCells = area - ranges.length;
    if (addedCells < 1 || addedCells > MAX_ADDED_CELLS) return false;
    const cellAttrs = table.type.schema.nodes[YfmTableNode.Cell].spec.attrs;
    return Object.entries(cellAttrs ?? {}).every(
        ([name, spec]) => Object.hasOwn(spec, 'default') || INHERITED_CELL_ATTRS.has(name),
    );
}

function splitRows({geometry, rect}: TableCellSelection, desc: TableDesc, emptyParagraph: Node) {
    const changes = [];
    for (let row = rect.top; row < rect.bottom; row++) {
        const ranges = [];
        let offset = rowOffsetAt(desc.rowsDesc[row], rect.left);
        for (let column = rect.left; column < rect.right; ) {
            const cell = geometry.cellAt(row, column);
            if (!cell) return null;
            const {left, right, top, bottom} = cell.rect;
            const from = offset;
            if (row === top) offset += cell.node.nodeSize;
            if (right - left > 1 || bottom - top > 1) {
                const parts = [];
                for (let col = left; col < right; col++) {
                    parts.push(splitPart(cell, row, col, emptyParagraph));
                }
                ranges.push({
                    from,
                    to: offset,
                    content: parts,
                    keptSize: row === top ? cell.node.content.size : 0,
                });
            }
            column = right;
        }
        if (ranges.length) changes.push({index: row, ranges});
    }
    return changes;
}

function splitPart({node, rect}: MappedCell, row: number, column: number, emptyParagraph: Node) {
    if (row === rect.top && column === rect.left) {
        return node.type.create(
            {...node.attrs, [YfmTableAttr.Rowspan]: null, [YfmTableAttr.Colspan]: null},
            node.content,
            node.marks,
        );
    }
    const attrs: Record<string, unknown> = {};
    for (const name of INHERITED_CELL_ATTRS) attrs[name] = node.attrs[name];
    return node.type.create(attrs, emptyParagraph);
}
