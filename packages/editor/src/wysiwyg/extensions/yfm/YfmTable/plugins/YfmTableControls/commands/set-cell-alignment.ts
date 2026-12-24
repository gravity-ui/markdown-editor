import type {Node} from 'prosemirror-model';
import type {Command, EditorState} from 'prosemirror-state';

import {YfmTableAttr} from '../../../YfmTableSpecs/const';
import {getCellAlignmentAxes} from '../../../YfmTableSpecs/utils';

import {type CellTargets, getTargetCells} from './cell-targets';

export type CellAlignment = Required<ReturnType<typeof getCellAlignmentAxes>>;
export type AlignmentChange =
    | {axis: 'halign'; value: CellAlignment['halign']}
    | {axis: 'valign'; value: CellAlignment['valign']};

export function setCellAlignment(targets: CellTargets, change: AlignmentChange): Command {
    return (state, dispatch) => {
        const cells = getTargetCells(state, targets);
        if (!cells?.size) return false;
        if (!dispatch) return true;

        const {tr} = state;
        for (const [pos, {node}] of cells) {
            const {halign, valign} = getCellAlignmentAxes(node.attrs);
            const attrs = {
                [YfmTableAttr.CellHAlign]:
                    change.axis === 'halign' ? change.value : (halign ?? null),
                [YfmTableAttr.CellVAlign]:
                    change.axis === 'valign' ? change.value : (valign ?? null),
                [YfmTableAttr.CellAlign]: null,
            };
            for (const [attr, value] of Object.entries(attrs)) {
                if (node.attrs[attr] !== value) tr.setNodeAttribute(pos, attr, value);
            }
        }
        if (tr.docChanged) dispatch(tr);
        return true;
    };
}

export function getCellAlignment(
    state: EditorState,
    targets: CellTargets,
    headerRowsEnabled = false,
): Partial<CellAlignment> {
    const cells = getTargetCells(state, targets);
    if (!cells) return {};
    return getCommonCellAlignment(
        cells.values(),
        (cell) => cell.node,
        (cell) => headerRowsEnabled && cell.isHeader,
    );
}

export function getCommonCellAlignment<T>(
    cells: Iterable<T>,
    getNode: (cell: T) => Node,
    isHeader: (cell: T) => boolean,
): Partial<CellAlignment> {
    let common: Partial<CellAlignment> | undefined;
    for (const cell of cells) {
        const node = getNode(cell);
        const {halign = 'start', valign = isHeader(cell) ? 'center' : 'top'} = getCellAlignmentAxes(
            node.attrs,
        );
        if (!common) {
            common = {halign, valign};
            continue;
        }
        if (common.halign !== halign) delete common.halign;
        if (common.valign !== valign) delete common.valign;
        if (!common.halign && !common.valign) break;
    }
    return common ?? {};
}
