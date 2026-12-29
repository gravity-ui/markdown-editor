import {EditorState, TextSelection} from 'prosemirror-state';
import {expect, it} from 'vitest';

import {applyCommand, expectRejectedCommand} from '../../../../../../../../tests/utils';
import {createTableState, getTableDesc} from '../../../../../../../../tests/yfm-table-controls';
import {YfmTableAttr} from '../../../YfmTableSpecs/const';

import {insertEmptyRow} from './insert-empty-row';

it.each([-1, 0.5, 2])(
    'should reject invalid cursor coordinate %s without dispatch',
    (coordinate) => {
        const state = createTableState('#|\n|| A | B ||\n|| C | D ||\n|#');
        const command = insertEmptyRow({tablePos: 0, rowIndex: 1, cursorCol: coordinate});
        expectRejectedCommand(state, command);
    },
);

it('should insert an empty row with inherited formatting and place its cursor', () => {
    const state = createTableState('#|\n|| A | B ||\n|| C |::{bg="red" align="center"} D ||\n|#');
    const {res, tr} = applyCommand(
        state,
        insertEmptyRow({tablePos: 0, rowIndex: 1, sourceRowIndex: 1, cursorCol: 1}),
    );
    expect(res).toBe(true);
    expect(getTableDesc(tr.doc.child(0)).rows).toBe(3);
    const cell = tr.doc.child(0).child(0).child(1).child(1);
    expect(tr.selection).toBeInstanceOf(TextSelection);
    expect(tr.selection.$from.node(-1)).toBe(cell);
    expect(tr.selection.$from.parentOffset).toBe(0);
    expect(tr.selection.empty).toBe(true);
    expect(cell.textContent).toBe('');
    expect(cell.attrs).toMatchObject({
        'data-bg': 'red',
        'data-cell-align': null,
        'data-halign': 'center',
        'data-valign': 'center',
        rowspan: null,
        colspan: null,
    });
    expect(() => tr.doc.check()).not.toThrow();
});

it('should inherit only explicit alignment from header cells', () => {
    const state = createTableState(
        '#|\n|:{header-rows="1"}\n||::{halign="start"} A |::{valign="top"} B | C ||\n|| D | E | F ||\n|#',
    );
    const {tr} = applyCommand(state, insertEmptyRow({tablePos: 0, rowIndex: 1, sourceRowIndex: 0}));
    const row = tr.doc.child(0).child(0).child(1);

    expect(tr.doc.child(0).attrs[YfmTableAttr.HeaderRows]).toBe(1);
    expect(row.child(0).attrs).toMatchObject({'data-halign': 'start', 'data-valign': null});
    expect(row.child(1).attrs).toMatchObject({'data-halign': null, 'data-valign': 'top'});
    expect(row.child(2).attrs).toMatchObject({'data-halign': null, 'data-valign': null});
});

it('should inherit formatting from a merged cell without copying its colspan', () => {
    const state = createTableState('#|\n||::{bg="blue" valign="bottom"} A | > ||\n|#');
    const {tr} = applyCommand(state, insertEmptyRow({tablePos: 0, rowIndex: 0, sourceRowIndex: 0}));
    const row = tr.doc.child(0).child(0).child(0);

    expect(row.childCount).toBe(2);
    row.forEach((cell) => {
        expect(cell.attrs).toMatchObject({
            'data-bg': 'blue',
            'data-valign': 'bottom',
            colspan: null,
        });
    });
});

it('should shrink the header block at an insertion inside it', () => {
    const initial = createTableState('#|\n|| A ||\n|| B ||\n|| C ||\n|#');
    const state = initial.apply(initial.tr.setNodeAttribute(0, YfmTableAttr.HeaderRows, 3));
    const {res, tr} = applyCommand(state, insertEmptyRow({tablePos: 0, rowIndex: 1, cursorCol: 0}));
    expect(res).toBe(true);
    expect(tr.doc.child(0).attrs[YfmTableAttr.HeaderRows]).toBe(1);
    expect(getTableDesc(tr.doc.child(0)).rows).toBe(4);
});

it('should extend a rowspan and select its owner when the inserted row is covered', () => {
    const state = createTableState('#|\n|| A |::{halign="end"} B ||\n|| ^ | C ||\n|#');
    const {res, tr} = applyCommand(
        state,
        insertEmptyRow({tablePos: 0, rowIndex: 1, sourceRowIndex: 0, cursorCol: 0}),
    );
    expect(res).toBe(true);
    expect(tr.selection.$from.parent.textContent).toBe('A');
    expect(tr.selection.$from.parentOffset).toBe(0);
    expect(tr.doc.child(0).child(0).child(0).child(0).attrs[YfmTableAttr.Rowspan]).toBe(3);
    expect(tr.doc.child(0).child(0).child(1).child(0).attrs[YfmTableAttr.CellHAlign]).toBe('end');
    expect(getTableDesc(tr.doc.child(0))).toMatchObject({rows: 3, cols: 2});
});

it('should keep the legacy cursor at the first new cell without a cursor option', () => {
    const state = createTableState('#|\n|| A | B ||\n|| C | D ||\n|#');
    const {res, tr} = applyCommand(state, insertEmptyRow({tablePos: 0, rowIndex: 1}));
    expect(res).toBe(true);
    expect(tr.selection.from).toBe(17);
    expect(tr.selection).toBeInstanceOf(TextSelection);
});

it('should insert a row without a cursor option above the matrix geometry limit', () => {
    const {schema} = createTableState('#|\n|| A ||\n|#');
    const rows = Array.from({length: 1002}, () =>
        schema.node(
            'yfm_tr',
            null,
            schema.node('yfm_td', {colspan: 1000}, schema.node('paragraph')),
        ),
    );
    const table = schema.node('yfm_table', null, schema.node('yfm_tbody', null, rows));
    const state = EditorState.create({doc: schema.node('doc', null, table)});

    const {res, tr} = applyCommand(state, insertEmptyRow({tablePos: 0, rowIndex: rows.length}));

    expect(res).toBe(true);
    const body = tr.doc.child(0).child(0);
    expect(body.childCount).toBe(1003);
    expect(tr.selection.$from.node(-2)).toBe(body.lastChild);
});
