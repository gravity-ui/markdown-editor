import {closeHistory} from 'prosemirror-history';
import type {Node} from 'prosemirror-model';
import {type Command, TextSelection} from 'prosemirror-state';

import {TableDesc} from 'src/wysiwyg/utils/table/table-desc';

import {YfmTableAttr} from '../../../YfmTableSpecs/const';

type DuplicateRangeParams = {
    tablePos: number;
    type: 'row' | 'column';
    rangeIdx: number;
};

export const duplicateRange =
    ({tablePos, type, rangeIdx}: DuplicateRangeParams): Command =>
    (state, dispatch) => {
        const table = state.doc.nodeAt(tablePos);
        const desc = table && TableDesc.create(table)?.bind(tablePos);
        if (!desc) return false;
        const range = (type === 'row' ? desc.base.getRowRanges() : desc.base.getColumnRanges())[
            rangeIdx
        ];
        if (!range) return false;
        if ('safeTopBoundary' in range) {
            if (
                !range.safeTopBoundary ||
                !range.safeBottomBoundary ||
                desc.base.isHeaderRow(range.startIdx) !== desc.base.isHeaderRow(range.endIdx)
            )
                return false;
        } else if (!range.safeLeftBoundary || !range.safeRightBoundary) return false;

        if (dispatch) {
            const tr = state.tr;
            let pos = 0;
            if (type === 'row') {
                const rows = desc.base.rowsDesc
                    .slice(range.startIdx, range.endIdx + 1)
                    .map(({node}) => copyNode(node));
                pos = desc.getPosForRow(range.endIdx).to;
                tr.insert(pos, rows);
                if (desc.base.isHeaderRow(range.startIdx)) {
                    tr.setNodeAttribute(
                        tablePos,
                        YfmTableAttr.HeaderRows,
                        desc.base.headerRows + rows.length,
                    );
                }
            } else {
                for (let row = desc.rows - 1; row >= 0; row--) {
                    const cells = desc.base.rowsDesc[row].cells
                        .slice(range.startIdx, range.endIdx + 1)
                        .flatMap((cell) => (cell.type === 'real' ? [copyNode(cell.node)] : []));
                    if (!cells.length) continue;
                    const cellPos = desc.getPosForCell(row, range.endIdx);
                    const insertPos = cellPos.type === 'real' ? cellPos.to : cellPos.closestPos;
                    if (row === 0) pos = insertPos;
                    tr.insert(insertPos, cells);
                }
            }
            tr.setSelection(TextSelection.near(tr.doc.resolve(pos + 1)));
            dispatch(closeHistory(tr).scrollIntoView());
        }
        return true;
    };

function copyNode(node: Node): Node {
    // Node views use node identity to detect copies.
    if (node.isText) return node.type.schema.text(node.textContent, node.marks);
    return node.type.create(node.attrs, node.content.content.map(copyNode), node.marks);
}
