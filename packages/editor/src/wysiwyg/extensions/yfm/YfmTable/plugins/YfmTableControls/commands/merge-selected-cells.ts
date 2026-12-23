import {Fragment} from 'prosemirror-model';
import type {Command} from 'prosemirror-state';

import {pType} from 'src/wysiwyg/extensions/base/specs';
import {TableCellSelection} from 'src/wysiwyg/utils/table/cell-selection/selection';
import {MAX_COLSPAN, TableDesc} from 'src/wysiwyg/utils/table/table-desc';

import {YfmTableAttr, YfmTableNode} from '../../../YfmTableSpecs/const';
import {hasSupportedYfmTableSize} from '../../../geometry';

import {applyRowChanges, rowOffsetAt} from './table-result';

const MAX_ROWSPAN = 65_534;

export const mergeSelectedCells: Command = (state, dispatch) => {
    const {selection} = state;
    if (!(selection instanceof TableCellSelection)) return false;
    const {geometry, rect, tablePos} = selection;
    if (geometry.table.type.name !== YfmTableNode.Table || selection.ranges.length < 2)
        return false;

    const width = rect.right - rect.left;
    const height = rect.bottom - rect.top;
    if (width > MAX_COLSPAN || height > MAX_ROWSPAN) return false;
    const desc = TableDesc.create(geometry.table);
    if (!desc || (rect.top < desc.headerRows && desc.headerRows < rect.bottom)) return false;
    // After the merge, all selected owners except one become virtual positions.
    if (!hasSupportedYfmTableSize(geometry.table, selection.ranges.length - 1)) return false;
    if (!dispatch) return true;

    const merged = createMergedCell(selection, width, height);
    if (!merged) return false;
    const changes = [];
    for (let row = rect.top; row < rect.bottom; row++) {
        const source = desc.rowsDesc[row];
        const from = rowOffsetAt(source, rect.left);
        const to = rowOffsetAt(source, rect.right);
        if (from === to) continue;
        const range = row === rect.top ? merged : {content: [], keptSize: 0};
        changes.push({index: row, ranges: [{from, to, ...range}]});
    }
    const tr = state.tr;
    const result = applyRowChanges(tr, tablePos, desc, changes)?.cellAt(rect.top, rect.left);
    if (!result) return false;
    tr.setSelection(TableCellSelection.create(tr.doc, tablePos + result.offset));
    dispatch(tr);
    return true;
};

function createMergedCell(selection: TableCellSelection, width: number, height: number) {
    const {geometry, rect} = selection;
    const cells = geometry.cellsInRect(rect);
    const first = cells[0]?.node;
    if (!first) return null;
    const emptyContent = Fragment.from(pType(first.type.schema).create());
    const blocks = cells.flatMap(({node}) =>
        node.content.eq(emptyContent) ? [] : node.content.content,
    );
    const cell = first.type.create(
        {
            ...first.attrs,
            [YfmTableAttr.Colspan]: width > 1 ? width : null,
            [YfmTableAttr.Rowspan]: height > 1 ? height : null,
        },
        blocks.length ? blocks : first.content,
        first.marks,
    );
    const keepFirst = !blocks.length || !first.content.eq(emptyContent);
    return {content: [cell], keptSize: keepFirst ? first.content.size : 0};
}
