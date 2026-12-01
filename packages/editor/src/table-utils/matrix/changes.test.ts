import {type Node, Schema} from 'prosemirror-model';
import {EditorState} from 'prosemirror-state';
import {Decoration, DecorationSet} from 'prosemirror-view';
import {assert, describe, expect, it} from 'vitest';

import {ExtensionsManager} from '#core';
import {BaseSchemaSpecs} from 'src/extensions/base/specs';
import {Table} from 'src/extensions/markdown/Table';

import {type MappedCell, createTableGeometry, getTableGeometry} from '../cell-selection/geometry';
import {TableCellSelection} from '../cell-selection/selection';

import {applyTableChanges} from './changes';
import {prepareMatrixCut} from './cut';
import {prepareMatrixPaste} from './paste';
import {extractTableMatrix} from './source';
import {readTableStructure} from './structure';

describe('table changes', () => {
    it('should preserve Markdown row attributes when pasting into one cell', () => {
        const {markupParser} = new ExtensionsManager({
            extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(Table),
        }).buildDeps();
        const original = markupParser.parse('| A | B |\n| --- | --- |\n| C | D |');
        const cells = getTableGeometry(original.child(0));
        assert(cells);
        const setup = EditorState.create({doc: original}).tr;
        const rowPositions: number[] = [];
        for (let row = 0; row < cells.height; row++) {
            const cell = cells.cellAt(row, 0);
            assert(cell);
            const pos = original.resolve(cell.offset).before();
            rowPositions.push(pos);
            setup.setNodeMarkup(pos, undefined, {'data-line': `saved-${row}`});
        }
        const state = EditorState.create({doc: setup.doc});
        const target = getTableGeometry(state.doc.child(0));
        assert(target);
        const source = extractTableMatrix(cells, {top: 1, left: 1, bottom: 2, right: 2});
        assert(source);

        const tr = prepareMatrixPaste(state, source, {
            kind: 'table',
            tablePos: 0,
            geometry: target,
            row: 0,
            column: 0,
        });
        assert(tr);

        expect(tr.doc.textContent).toBe('DBCD');
        expect(
            rowPositions.map((pos) => tr.doc.nodeAt(tr.mapping.map(pos))?.attrs['data-line']),
        ).toEqual(['saved-0', 'saved-1']);
    });

    it.each([false, true])(
        'should update cells and keep sibling decorations with wrappers=%s',
        (wrapped) => {
            const {schema, table} = customTable(wrapped);
            const before = table([
                ['A', 'B'],
                ['C', 'D'],
            ]);
            const after = table(
                [
                    ['X', 'B'],
                    ['C', 'D'],
                ],
                'red',
            );
            const doc = schema.node('doc', null, before);
            const kept = geometry(before).cellAt(0, 1);
            assert(kept);
            const decorations = DecorationSet.create(doc, [
                Decoration.node(kept.offset, kept.offset + kept.node.nodeSize, {class: 'keep'}),
            ]);
            const tr = EditorState.create({doc}).tr;

            expect(applyTableChanges(tr, 0, after)).toBe(true);

            expect(tr.doc.firstChild?.eq(after)).toBe(true);
            expect(decorations.map(tr.mapping, tr.doc).find()).toHaveLength(1);
            expect(tr.mapping.mapResult(kept.offset + 1).deleted).toBe(false);
        },
    );

    it.each([false, true])(
        'should cut equal rows and keep the surviving row with wrappers=%s',
        (wrapped) => {
            const {schema, table} = customTable(wrapped);
            const original = table([
                ['A', 'B'],
                ['A', 'B'],
            ]);
            const doc = schema.node('doc', null, original);
            const cells = geometry(original);
            const kept = cells.cellAt(1, 0);
            const first = cells.cellAt(0, 0);
            const last = cells.cellAt(0, 1);
            assert(kept && first && last);
            const selection = TableCellSelection.create(doc, first.offset, last.offset);
            const decorations = DecorationSet.create(doc, [
                Decoration.node(kept.offset, kept.offset + kept.node.nodeSize, {class: 'keep'}),
            ]);
            const state = EditorState.create({doc, selection});
            const pending = state.tr.insertText('X', kept.offset + 1).steps[0];

            const tr = prepareMatrixCut(state, selection);
            assert(tr);

            expect(tr.doc.firstChild?.eq(table([['A', 'B']]))).toBe(true);
            expect(decorations.map(tr.mapping, tr.doc).find()).toHaveLength(1);
            const mapped = pending.map(tr.mapping);
            assert(mapped);
            expect(mapped.apply(tr.doc).doc?.textContent).toBe('XAB');
        },
    );

    it('should keep footer rows in their section after cutting a body row', () => {
        const {schema, table} = customTable(false, true);
        const original = table([
            ['A', 'B'],
            ['A', 'B'],
            ['A', 'B'],
        ]);
        const doc = schema.node('doc', null, original);
        const cells = geometry(original);
        const first = cells.cellAt(1, 0);
        const last = cells.cellAt(1, 1);
        const footer = cells.cellAt(2, 0);
        assert(first && last && footer);
        const selection = TableCellSelection.create(doc, first.offset, last.offset);
        const decorations = DecorationSet.create(doc, [
            Decoration.node(footer.offset, footer.offset + footer.node.nodeSize, {class: 'keep'}),
        ]);

        const tr = prepareMatrixCut(EditorState.create({doc, selection}), selection);
        assert(tr);

        expect(tr.doc.child(0).child(0).childCount).toBe(1);
        expect(tr.doc.child(0).child(1).eq(original.child(1))).toBe(true);
        expect(decorations.map(tr.mapping, tr.doc).find()).toHaveLength(1);
    });

    it('should keep raw cell attributes and footer row origins', () => {
        const {table} = customTable(false, true);
        const original = table(
            [
                ['A', 'B'],
                ['C', 'D'],
            ],
            'unsupported',
        );
        const cells = geometry(original);

        const source = extractTableMatrix(cells, {top: 1, left: 1, bottom: 2, right: 2});
        assert(source);

        expect(source.rows).toEqual([1]);
        expect(source.cells[0].node).toBe(cells.cellAt(1, 1)?.node);
        expect(source.cells[0].rect).toEqual({top: 0, left: 0, bottom: 1, right: 1});
        expect(
            extractTableMatrix(cells, {top: 0, left: 0, bottom: 1, right: 1})?.cells[0].node.attrs
                .color,
        ).toBe('unsupported');
    });
});

function customTable(wrapped: boolean, footer = false) {
    const rowContent = wrapped ? 'outer' : 'row+';
    const schema: Schema = new Schema({
        nodes: {
            doc: {content: 'table+'},
            text: {},
            table: {
                content: footer ? 'body foot' : rowContent,
                tableGeometry: geometry,
                tableMatrix: {
                    read: (table) => readTableStructure(table, schema.nodes.row),
                    cell: (cellSchema, input) => ({
                        type: cellSchema.nodes.cell,
                        attrs: input.source.node.attrs,
                    }),
                    buildTable: (_schema, {rows, origin}) => {
                        const bodyRows = footer
                            ? origin.rows.filter((row) => row < origin.table.child(0).childCount)
                                  .length
                            : undefined;
                        const result = wrapRows(
                            rows.map((cells) => schema.node('row', null, cells)),
                            bodyRows,
                        );
                        return {
                            table: result,
                            rect: {top: 0, left: 0, bottom: rows.length, right: rows[0].length},
                        };
                    },
                },
            },
            outer: {content: 'inner'},
            inner: {content: 'row+'},
            body: {content: 'row*'},
            foot: {content: 'row+'},
            row: {content: 'cell+'},
            cell: {content: 'text*', attrs: {color: {default: null}}},
        },
    });
    const table = (rows: string[][], color: string | null = null) => {
        const nodes = rows.map((cells, top) =>
            schema.node(
                'row',
                null,
                cells.map((text, left) =>
                    schema.node(
                        'cell',
                        {color: top === 0 && left === 0 ? color : null},
                        schema.text(text),
                    ),
                ),
            ),
        );
        return wrapRows(nodes);
    };
    return {schema, table};

    function wrapRows(rows: Node[], bodyRows = rows.length - 1): Node {
        if (footer) {
            return schema.node('table', null, [
                schema.node('body', null, rows.slice(0, bodyRows)),
                schema.node('foot', null, rows.slice(bodyRows)),
            ]);
        }
        return schema.node(
            'table',
            null,
            wrapped ? schema.node('outer', null, schema.node('inner', null, rows)) : rows,
        );
    }
}

function geometry(table: Node) {
    const cells: MappedCell[] = [];
    let height = 0;
    let width = 0;
    table.descendants((row, offset) => {
        if (row.type.name !== 'row') return true;
        const top = height++;
        width = row.childCount;
        row.forEach((node, cellOffset, left) => {
            cells.push({
                node,
                offset: offset + cellOffset + 2,
                rect: {top, left, bottom: top + 1, right: left + 1},
            });
        });
        return false;
    });
    return createTableGeometry(table, width, height, cells);
}
