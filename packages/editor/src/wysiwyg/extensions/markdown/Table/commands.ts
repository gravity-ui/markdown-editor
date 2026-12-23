import type {Node, ResolvedPos} from '#pm/model';
import {type Command, type EditorState, TextSelection, type Transaction} from '#pm/state';
import type {EditorView} from '#pm/view';
import {pType} from 'src/wysiwyg/extensions/base/specs';
import {getChildByIndex} from 'src/wysiwyg/utils/node-children';
import {findParentTableFromPos} from 'src/wysiwyg/utils/table';
import {
    TableCellSelection,
    prepareCellClear,
} from 'src/wysiwyg/utils/table/cell-selection/selection';

import {TableNode} from './const';
import {
    findParentBodyOnPos,
    findParentCellOnPos,
    findParentHeadOnPos,
    findParentRowOnPos,
} from './helpers';

export const preventRequiredRowDeletion: Command = (state) => {
    const {selection} = state;
    if (
        !(selection instanceof TableCellSelection) ||
        selection.geometry.table.type !== state.schema.nodes[TableNode.Table] ||
        !selection.isRowSelection() ||
        selection.isColSelection()
    )
        return false;
    const {rect, geometry} = selection;
    const removesRequiredRows =
        rect.top === 0 || (rect.top === 1 && rect.bottom === geometry.height);
    return removesRequiredRows && prepareCellClear(state, selection)?.docChanged === false;
};

const moveToNextRow = (
    $pos: ResolvedPos,
    state: EditorState,
    dispatch: EditorView['dispatch'] | undefined,
) => {
    const tableRes = findParentTableFromPos($pos);
    if (!tableRes) return false;

    const tableHeadResult = findParentHeadOnPos($pos);
    const tableBodyResult = findParentBodyOnPos($pos);
    if (!tableHeadResult && !tableBodyResult) return false;

    const tableRowResult = findParentRowOnPos($pos);
    const tableCellResult = findParentCellOnPos($pos);
    if (!tableRowResult || !tableCellResult) return false;

    const cellIndex = $pos.index(tableCellResult.depth - 1);
    const rowIndex = $pos.index(tableRowResult.depth - 1);

    if (!dispatch) return true;

    const goToNextRow = (tr: Transaction, nextRow: Node, nextRowPos: number) => {
        const cell = getChildByIndex(nextRow, cellIndex);
        if (cell) {
            const cellPos = nextRowPos + 1 + cell.offset;
            tr.setSelection(TextSelection.create(tr.doc, cellPos + cell.node.nodeSize - 1));
        } else {
            // fallback if cell not found
            const $rowEnd = tr.doc.resolve(nextRowPos + nextRow.nodeSize - 1);
            tr.setSelection(TextSelection.near($rowEnd, -1));
        }
    };

    const exitTable = (tr: Transaction) => {
        const afterTablePos = tableRes.pos + tableRes.node.nodeSize;
        tr.insert(afterTablePos, pType(state.schema).create());
        tr.setSelection(TextSelection.create(tr.doc, afterTablePos + 1));
    };

    const tr = state.tr;

    if (tableHeadResult) {
        // in table head
        const tableBody = getChildByIndex(tableRes.node, tableRes.node.childCount - 1);
        if (tableBody && tableBody.node !== tableHeadResult.node && tableBody.node.firstChild) {
            goToNextRow(tr, tableBody.node.firstChild, tableRes.start + tableBody.offset + 1);
        } else {
            // no table body or it is empty
            exitTable(tr);
        }
    } else {
        // in table body
        const nextRow = getChildByIndex(tableBodyResult!.node, rowIndex + 1);
        if (nextRow) {
            goToNextRow(tr, nextRow.node, tableBodyResult!.start + nextRow.offset);
        } else {
            // pos in last row
            exitTable(tr);
        }
    }

    dispatch(tr.scrollIntoView());

    return true;
};

export const moveToNextRowCommand: Command = (state, dispatch) => {
    return (
        moveToNextRow(state.selection.$head, state, dispatch) ||
        moveToNextRow(state.selection.$anchor, state, dispatch)
    );
};
