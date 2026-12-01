import {history, redo, undo} from 'prosemirror-history';
import {Fragment, type Node, Schema} from 'prosemirror-model';
import {EditorState, TextSelection, type Transaction} from 'prosemirror-state';
import {Decoration, DecorationSet} from 'prosemirror-view';
import {assert, describe, expect, it} from 'vitest';

import {ExtensionsManager} from '#core';
import {BaseSchemaSpecs} from 'src/extensions/base/specs';
import {Table, TableNode} from 'src/extensions/markdown/Table';
import {YfmTable} from 'src/extensions/yfm/YfmTable';
import {YfmTableNode} from 'src/extensions/yfm/YfmTable/YfmTableSpecs/const';
import {getTableGeometry} from 'src/table-utils/cell-selection/geometry';
import {TableCellSelection} from 'src/table-utils/cell-selection/selection';

import {prepareMatrixCut} from './cut';

const {schema, markupParser, serializer} = new ExtensionsManager({
    extensions: (builder) =>
        builder.use(BaseSchemaSpecs, {}).use(Table).use(YfmTable, {controls: false}),
}).buildDeps();

describe('matrix cut', () => {
    it.each([
        {
            name: 'Markdown header promotion',
            markup: '| H | X |\n| --- | --- |\n| A | B |\n| C | D |',
            end: [0, 1],
        },
        {
            name: 'Markdown required body recreation',
            markup: '| H | X |\n| --- | --- |\n| A | B |',
            end: [0, 1],
        },
        {name: 'Markdown columns', markup: '| H | X |\n| --- | --- |\n| A | B |', end: [1, 0]},
        {name: 'YFM rows', markup: '#|\n|| A | B ||\n|| C | D ||\n|#', end: [0, 1]},
        {name: 'YFM columns', markup: '#|\n|| A | B ||\n|| C | D ||\n|#', end: [1, 0]},
    ])('should preserve metadata through Cut and Undo for $name', ({markup, end}) => {
        let nodes = schema.spec.nodes;
        for (const name of [...Object.values(TableNode), ...Object.values(YfmTableNode)]) {
            const spec = nodes.get(name);
            assert(spec);
            nodes = nodes.update(name, {...spec, attrs: {...spec.attrs, payload: {default: null}}});
        }
        const custom = new Schema({nodes, marks: schema.spec.marks});
        const parsed = custom.nodeFromJSON(markupParser.parse(markup).toJSON());
        const setup = EditorState.create({doc: parsed}).tr;
        parsed.descendants((node, pos) => {
            if (node.type.spec.attrs?.payload)
                setup.setNodeMarkup(pos, undefined, {...node.attrs, payload: {id: pos}});
        });
        const doc = setup.doc;
        const table = doc.child(0);
        const geometry = getTableGeometry(table);
        assert(geometry);
        const first = geometry.cellAt(0, 0);
        const last = geometry.cellAt(end[0], end[1]);
        assert(first && last);
        const selection = TableCellSelection.create(doc, first.offset, last.offset);
        let state = EditorState.create({doc, selection, plugins: [history()]});
        const tr = prepareMatrixCut(state, selection);
        assert(tr);
        const result = tr.doc.child(0);
        expect(result.attrs.payload).toEqual(table.attrs.payload);
        table.forEach((section, _offset, index) => {
            expect(result.child(index).attrs.payload).toEqual(section.attrs.payload);
        });
        const sourceRows: Node[] = [];
        table.forEach((section) => section.forEach((row) => sourceRows.push(row)));
        const remainingRows = end[1] === 1 ? sourceRows.slice(1) : sourceRows;
        const resultRows: Node[] = [];
        result.forEach((section) => section.forEach((row) => resultRows.push(row)));
        expect(resultRows.slice(0, remainingRows.length).map((row) => row.attrs.payload)).toEqual(
            remainingRows.map((row) => row.attrs.payload),
        );
        for (const [index, row] of resultRows.slice(0, remainingRows.length).entries()) {
            const expected = remainingRows[index];
            row.forEach((cell, _offset, column) => {
                expect(cell.attrs.payload).toEqual(
                    expected.child(column + (end[1] === 0 ? 1 : 0)).attrs.payload,
                );
            });
        }
        for (const row of resultRows.slice(remainingRows.length)) {
            expect(row.attrs.payload).toBeNull();
            row.forEach((cell) => expect(cell.attrs.payload).toBeNull());
        }
        expect(() => tr.doc.check()).not.toThrow();
        const dispatch = (transaction: Transaction) => {
            state = state.apply(transaction);
        };
        dispatch(tr);
        expect(undo(state, dispatch)).toBe(true);
        expect(state.doc.eq(doc)).toBe(true);
        expect(redo(state, dispatch)).toBe(true);
        expect(state.doc.eq(tr.doc)).toBe(true);
    });

    it.each([
        {
            name: 'YFM columns',
            markup: '#|\n|| A | A ||\n|| B | B ||\n|#',
            end: [1, 0],
            keep: [0, 1],
            expected: '#|\n|| A ||\n|| B ||\n|#',
        },
        {
            name: 'YFM rows',
            markup: '#|\n|| A | B ||\n|| A | B ||\n|#',
            end: [0, 1],
            keep: [1, 0],
            expected: '#|\n|| A | B ||\n|#',
        },
        {
            name: 'Markdown columns',
            markup: '| A | A |\n| --- | --- |\n| B | B |',
            end: [1, 0],
            keep: [0, 1],
            expected: '| A |\n| --- |\n| B |',
        },
        {
            name: 'Markdown rows after header promotion',
            markup: '| H | H |\n| --- | --- |\n| A | B |\n| A | B |',
            end: [0, 1],
            keep: [2, 0],
            expected: '| A | B |\n| --- | --- |\n| A | B |',
        },
        {
            name: 'Markdown body rows',
            markup: '| H | H |\n| --- | --- |\n| A | B |\n| A | B |',
            start: [1, 0],
            end: [1, 1],
            keep: [2, 0],
            expected: '| H | H |\n| --- | --- |\n| A | B |',
        },
    ])(
        'should preserve surviving cell positions when cutting equal $name',
        ({markup, start = [0, 0], end, keep, expected}) => {
            const doc = markupParser.parse(markup);
            const geometry = getTableGeometry(doc.child(0));
            assert(geometry);
            const anchor = geometry.cellAt(start[0], start[1]);
            const head = geometry.cellAt(end[0], end[1]);
            const cell = geometry.cellAt(keep[0], keep[1]);
            assert(anchor && head && cell);
            const selection = TableCellSelection.create(doc, anchor.offset, head.offset);
            const decorations = DecorationSet.create(doc, [
                Decoration.node(cell.offset, cell.offset + cell.node.nodeSize, {class: 'keep'}),
            ]);
            const textPos = cell.offset + (cell.node.inlineContent ? 1 : 2);
            let state = EditorState.create({doc, selection, plugins: [history()]});
            const dispatch = (tr: Transaction) => {
                state = state.apply(tr);
            };
            const pending = state.tr.insertText('X', textPos).steps[0];

            const tr = prepareMatrixCut(state, selection);
            assert(tr);

            expect(tr.doc).toMatchNode(markupParser.parse(expected));
            expect(tr.mapping.mapResult(textPos).deleted).toBe(false);
            expect(decorations.map(tr.mapping, tr.doc).find()).toHaveLength(1);
            const mapped = pending.map(tr.mapping);
            assert(mapped);
            expect(mapped.apply(tr.doc).doc?.textContent).toContain('XA');
            dispatch(tr);
            expect(undo(state, dispatch)).toBe(true);
            expect(state.doc).toMatchNode(doc);
            expect(state.selection.eq(selection)).toBe(true);
            expect(redo(state, dispatch)).toBe(true);
            expect(state.doc).toMatchNode(tr.doc);
        },
    );

    it.each([
        {name: 'clearing cells', endColumn: 0},
        {name: 'removing a row', endColumn: 1},
    ])('should reject $name when the remaining table content is invalid', ({endColumn}) => {
        const original = markupParser.parse('#|\n|| A | B ||\n|| C | D ||\n|#');
        const cell = getTableGeometry(original.firstChild!)!.cellAt(1, 1)!;
        const invalid = schema.nodes.paragraph.create(null, schema.nodes.paragraph.create());
        const doc = EditorState.create({doc: original}).tr.replaceWith(
            cell.offset + 1,
            cell.offset + 1 + cell.node.content.size,
            invalid,
        ).doc;
        const geometry = getTableGeometry(doc.firstChild!)!;
        const selection = TableCellSelection.create(
            doc,
            geometry.cellAt(0, 0)!.offset,
            geometry.cellAt(0, endColumn)!.offset,
        );
        const state = EditorState.create({doc, selection});

        expect(prepareMatrixCut(state, selection)).toBeNull();
    });

    it.each([
        {name: 'clear cells', endColumn: 0, expected: '#|\n|| | B ||\n|| C | D ||\n|#'},
        {name: 'remove a row', endColumn: 1, expected: '#|\n|| C | D ||\n|#'},
    ])('should $name when an unrelated node is invalid', ({endColumn, expected}) => {
        const table = markupParser.parse('#|\n|| A | B ||\n|| C | D ||\n|#').firstChild!;
        const invalid = schema.nodes.paragraph.create(null, schema.nodes.paragraph.create());
        const doc = schema.node('doc', null, [table, invalid]);
        const geometry = getTableGeometry(table)!;
        const selection = TableCellSelection.create(
            doc,
            geometry.cellAt(0, 0)!.offset,
            geometry.cellAt(0, endColumn)!.offset,
        );
        const state = EditorState.create({doc, selection});

        const tr = prepareMatrixCut(state, selection)!;

        expect(tr).not.toBeNull();
        expect(tr.doc.firstChild).toMatchNode(markupParser.parse(expected).firstChild!);
        expect(tr.doc.lastChild).toBe(invalid);
    });

    it('should remove a whole one-cell table without leaving a table skeleton', () => {
        const tr = cut('#|\n|| only ||\n|#', [0, 0], [0, 0])!;

        expect(tr.doc).toMatchNode(markupParser.parse(''));
        expect(tr.selection).toBeInstanceOf(TextSelection);
        expect(() => tr.doc.check()).not.toThrow();
    });

    it.each([
        {
            name: 'promote the first remaining Markdown row after removing the header',
            from: [0, 0],
            to: [0, 1],
            expected: '| A | B |\n| --- | --- |\n| C | D |',
        },
        {
            name: 'remove a middle row and put the cursor at the next row',
            from: [1, 0],
            to: [1, 1],
            expected: '| H1 | H2 |\n| --- | --- |\n| C | D |',
        },
        {
            name: 'remove a full column and keep both mandatory sections',
            from: [0, 1],
            to: [2, 1],
            expected: '| H1 |\n| --- |\n| A |\n| C |',
        },
    ])('should $name', ({from, to, expected}) => {
        const tr = cut('| H1 | H2 |\n| --- | --- |\n| A | B |\n| C | D |', from, to)!;

        expect(tr.doc).toMatchNode(markupParser.parse(expected));
        expect(tr.selection).toBeInstanceOf(TextSelection);
        expect(tr.selection.$from.parentOffset).toBe(0);
        expectValidTable(tr.doc);
    });

    it('should clear an inner rectangle without removing rows or columns', () => {
        const tr = cut(
            '| H1 | H2 | H3 |\n| --- | --- | --- |\n| A | B | C |\n| D | E | F |',
            [1, 1],
            [1, 1],
        )!;

        expect(tr.doc).toMatchNode(
            markupParser.parse('| H1 | H2 | H3 |\n| --- | --- | --- |\n| A | | C |\n| D | E | F |'),
        );
        expect(tr.selection).toBeInstanceOf(TableCellSelection);
        expect(tr.selection.ranges).toHaveLength(1);
        expectValidTable(tr.doc);
    });

    it.each([
        {
            name: 'keep a required empty body after cutting the last Markdown body row',
            from: [1, 0],
            expected: '| H |\n| ---: |\n| |',
        },
        {
            name: 'promote the only body row and create a required empty body',
            from: [0, 0],
            expected: '| A |\n| ---: |\n| |',
        },
    ])('should $name', ({from, expected}) => {
        const tr = cut('| H |\n| ---: |\n| A |', from, from)!;

        expect(tr.doc).toMatchNode(markupParser.parse(expected));
        expectValidTable(tr.doc);
    });

    it('should normalize alignment in a promoted row and its required empty body', () => {
        const original = markupParser.parse('| H |\n| --- |\n| A |');
        const geometry = getTableGeometry(original.child(0));
        assert(geometry);
        const header = geometry.cellAt(0, 0);
        const body = geometry.cellAt(1, 0);
        assert(header && body);
        const doc = EditorState.create({doc: original}).tr.setNodeMarkup(body.offset, undefined, {
            'cell-align': 'invalid',
        }).doc;
        const selection = TableCellSelection.create(doc, header.offset);

        const tr = prepareMatrixCut(EditorState.create({doc, selection}), selection);
        assert(tr);

        expect(tr.doc).toMatchNode(markupParser.parse('| A |\n| --- |\n| |'));
    });

    it('should preserve covered rows and remaining spans after cutting another row', () => {
        const tr = cut('#|\n|| remove | remove ||\n|| A | > ||\n|| ^ | ^ ||\n|#', [0, 0], [0, 1])!;

        expect(tr.doc).toMatchNode(markupParser.parse('#|\n|| A | > ||\n|| ^ | ^ ||\n|#'));
        expect(tr.selection.$from.parent.textContent).toBe('A');
        expectValidTable(tr.doc);
    });

    it('should reduce YFM header rows by the removed header count', () => {
        const original = markupParser.parse('#|\n|| A ||\n|| B ||\n|| C ||\n|#');
        const table = original.firstChild!;
        const doc = original.copy(
            Fragment.from(table.type.create({'data-header-rows': 2}, table.content)),
        );
        const geometry = getTableGeometry(doc.firstChild!)!;
        const selection = TableCellSelection.create(doc, geometry.cellAt(0, 0)!.offset);
        const state = EditorState.create({doc, selection});

        const tr = prepareMatrixCut(state, selection)!;

        expect(tr.doc.firstChild!.attrs['data-header-rows']).toBe(1);
        expect(tr.doc.textContent).toBe('BC');
        expectValidTable(tr.doc);
    });
});

function cut(markup: string, from: number[], to: number[]) {
    const doc = markupParser.parse(markup);
    const geometry = getTableGeometry(doc.firstChild!)!;
    const selection = TableCellSelection.create(
        doc,
        geometry.cellAt(from[0], from[1])!.offset,
        geometry.cellAt(to[0], to[1])!.offset,
    );
    const state = EditorState.create({doc, selection});
    return prepareMatrixCut(state, selection);
}

function expectValidTable(doc: Node) {
    expect(() => doc.check()).not.toThrow();
    expect(getTableGeometry(doc.firstChild!)).not.toBeNull();
    expect(markupParser.parse(serializer.serialize(doc))).toMatchNode(doc);
}
