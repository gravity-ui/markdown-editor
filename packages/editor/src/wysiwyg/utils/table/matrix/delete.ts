import {closeHistory} from 'prosemirror-history';
import type {Command} from 'prosemirror-state';

import {TableCellSelection, prepareCellClear} from '../cell-selection/selection';

import {prepareMatrixCut} from './cut';

export const deleteSelectedCells: Command = (state, dispatch, view) => {
    const {selection} = state;
    if (!(selection instanceof TableCellSelection)) return false;
    let tr = prepareCellClear(state, selection);
    if (tr && !tr.docChanged && (selection.isRowSelection() || selection.isColSelection())) {
        tr = prepareMatrixCut(state, selection);
    }
    if (tr?.docChanged && dispatch) {
        dispatch(closeHistory(tr).scrollIntoView());
        if (view) dispatch(closeHistory(view.state.tr));
    }
    return true;
};
