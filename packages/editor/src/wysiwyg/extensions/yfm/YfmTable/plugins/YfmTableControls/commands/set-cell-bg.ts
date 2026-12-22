import type {Node} from 'prosemirror-model';

import type {Command} from '#pm/state';

import {YfmTableAttr} from '../../../YfmTableSpecs/const';

import {type CellTargets, getTargetCells} from './cell-targets';

export type SetCellBgParams = CellTargets & {
    bg: string | null;
};

export const setCellBg = (params: SetCellBgParams): Command => {
    return (state, dispatch) => {
        const targets = getTargetCells(state, params);
        if (!targets) return false;

        if (!dispatch) return true;

        const {tr} = state;
        const newBgValue = params.bg || null;

        for (const [pos, {node}] of targets) {
            if (node.attrs[YfmTableAttr.CellBg] === newBgValue) continue;
            tr.setNodeAttribute(pos, YfmTableAttr.CellBg, newBgValue);
        }

        if (tr.docChanged) dispatch(tr);

        return true;
    };
};

export function getCommonCellBg<T>(cells: Iterable<T>, getNode: (cell: T) => Node) {
    let common: string | null | undefined;
    for (const cell of cells) {
        const bg = getNode(cell).attrs[YfmTableAttr.CellBg] || null;
        if (common !== undefined && common !== bg) return undefined;
        common = bg;
    }
    return common;
}
