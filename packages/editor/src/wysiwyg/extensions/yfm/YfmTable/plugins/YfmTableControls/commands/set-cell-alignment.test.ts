import {history, redo, undo} from 'prosemirror-history';
import {assert, expect, it, vi} from 'vitest';

import {applyCommand} from '../../../../../../../../tests/utils';
import {createTableState, getTableDesc} from '../../../../../../../../tests/yfm-table-controls';
import {getSelectedCellsForColumns, getSelectedCellsForRows} from '../utils';

import {getCellAlignment, setCellAlignment} from './set-cell-alignment';

const firstCellPos = 3;

it('should keep horizontal alignment and background when changing a row vertically', () => {
    const state = createTableState('#|\n||::{bg="red" halign="end"} A | B ||\n|| C | D ||\n|#');
    const {tr} = applyCommand(
        state,
        setCellAlignment({tablePos: 0, rows: [0]}, {axis: 'valign', value: 'bottom'}),
    );

    expect(tr.doc).toMatchNode(
        createTableState(
            '#|\n||::{bg="red" halign="end" valign="bottom"} A |::{valign="bottom"} B ||\n|| C | D ||\n|#',
        ).doc,
    );
});

it('should keep a nested table unchanged when aligning the outer row', () => {
    const state = createTableState('#|\n||\n\n#|\n||::{halign="end"} Inner ||\n|#\n\n||\n|#');
    const nested = state.doc.nodeAt(firstCellPos)?.firstChild;
    assert(nested?.type.name === 'yfm_table');

    const {tr} = applyCommand(
        state,
        setCellAlignment({tablePos: 0, rows: [0]}, {axis: 'halign', value: 'center'}),
    );
    const cell = tr.doc.nodeAt(firstCellPos);
    expect(cell?.attrs['data-halign']).toBe('center');
    expect(cell?.firstChild).toMatchNode(nested);
});

it('should migrate legacy cells and undo the whole column in one step', () => {
    const base = createTableState('#|\n|| A ||\n|| B ||\n|#');
    const state = base
        .apply(base.tr.setNodeAttribute(firstCellPos, 'data-cell-align', 'cell-align-bottom-right'))
        .reconfigure({plugins: [history()]});
    const {tr} = applyCommand(
        state,
        setCellAlignment({tablePos: 0, cols: [0]}, {axis: 'halign', value: 'end'}),
    );
    const updated = state.apply(tr);
    expect(updated.doc).toMatchNode(
        createTableState('#|\n||::{halign="end" valign="bottom"} A ||\n||::{halign="end"} B ||\n|#')
            .doc,
    );

    const restored = updated.apply(applyCommand(updated, undo).tr);
    expect(restored.doc).toMatchNode(state.doc);
    expect(applyCommand(restored, redo).tr.doc).toMatchNode(updated.doc);
});

it('should compare each axis separately using start and top for missing values', () => {
    const state = createTableState(
        '#|\n|| A |::{halign="start" valign="bottom"} B ||\n||::{halign="end" valign="top"} C | D ||\n|#',
    );
    const table = getTableDesc(state.doc.child(0)).bind(0);
    const row = getSelectedCellsForRows(table, table.base.getRowRangeByRowIdx(0));
    const column = getSelectedCellsForColumns(table, table.base.getColumnRangeByColumnIdx(0));
    expect(getCellAlignment(row)).toEqual({halign: 'start'});
    expect(getCellAlignment(column)).toEqual({valign: 'top'});
});

it('should use middle only for header cells without explicit vertical alignment', () => {
    const state = createTableState(
        '#|\n|:{header-rows="1"}\n|| A |::{valign="top"} B ||\n|| C | D ||\n|#',
    );
    const table = getTableDesc(state.doc.child(0)).bind(0);
    const header = getSelectedCellsForRows(table, table.base.getRowRangeByRowIdx(0));
    const column = getSelectedCellsForColumns(table, table.base.getColumnRangeByColumnIdx(0));

    expect(getCellAlignment([header[0]], true).valign).toBe('center');
    expect(getCellAlignment(header, true)).toEqual({halign: 'start'});
    expect(getCellAlignment(column, true)).toEqual({halign: 'start'});
    expect(getCellAlignment(column, false).valign).toBe('top');
});

it('should find common alignment across merged columns', () => {
    const state = createTableState('#|\n||::{halign="end"} A | > ||\n|| B | C ||\n|#');
    const table = getTableDesc(state.doc.child(0)).bind(0);
    const columns = getSelectedCellsForColumns(table, table.base.getColumnRangeByColumnIdx(0));

    expect(getCellAlignment(columns)).toEqual({valign: 'top'});
});

it('should write an explicit default to a merged cell and skip a repeated choice', () => {
    const state = createTableState('#|\n|| A | > | B ||\n|#');
    const targets = {tablePos: 0, cells: [{row: 0, col: 1}]};
    const command = setCellAlignment(targets, {axis: 'halign', value: 'start'});
    const {tr} = applyCommand(state, command);
    expect(tr.doc).toMatchNode(createTableState('#|\n||::{halign="start"} A | > | B ||\n|#').doc);

    const dispatch = vi.fn();
    expect(command(state.apply(tr), dispatch)).toBe(true);
    expect(dispatch).not.toHaveBeenCalled();
});

it('should prefer explicit values over legacy axes in a mixed selection', () => {
    const base = createTableState('#|\n||::{halign="end"} A | B | C ||\n|#');
    const state = base.apply(
        base.tr.setNodeAttribute(firstCellPos, 'data-cell-align', 'cell-align-bottom-left'),
    );
    const table = getTableDesc(state.doc.child(0)).bind(0);
    const row = getSelectedCellsForRows(table, table.base.getRowRangeByRowIdx(0));
    expect(getCellAlignment([row[0]])).toEqual({
        halign: 'end',
        valign: 'bottom',
    });
    expect(getCellAlignment(row)).toEqual({});
});
