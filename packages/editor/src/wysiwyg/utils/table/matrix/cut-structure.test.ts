import {history, redo, undo} from 'prosemirror-history';
import {type Node, Schema} from 'prosemirror-model';
import {EditorState, type Transaction} from 'prosemirror-state';
import {Decoration, DecorationSet} from 'prosemirror-view';
import {assert, describe, expect, it} from 'vitest';

import {type MappedCell, createTableGeometry} from '../cell-selection/geometry';
import {TableCellSelection} from '../cell-selection/selection';

import {prepareMatrixCut} from './cut';
import {readTableStructure} from './structure';
import type {TableRange} from './types';

describe('matrix cut structure', () => {
    it.each(['', 'A'])(
        'should remove wrappers and preserve equal surviving cells with text=%s',
        (text) => {
            const {table} = customTable({wrapped: true});
            const original = table([
                [text, text],
                [text, text],
            ]);
            const {tr, pendingDoc} = cutAndCheckMapping(original, [0, 0], [1, 0], [0, 1], [0, 0]);

            expect(tr.doc.firstChild?.eq(table([[text], [text]]))).toBe(true);
            expect(pendingDoc.textContent).toBe(`X${text}${text}`);
        },
    );

    it('should remove a whole row wrapper and keep the following wrapper content', () => {
        const {table} = customTable({wrappedRows: true});
        const original = table([
            ['A', 'B'],
            ['A', 'B'],
        ]);
        const {tr, pendingDoc} = cutAndCheckMapping(original, [0, 0], [0, 1], [1, 0], [0, 0]);

        expect(tr.doc.firstChild?.eq(table([['A', 'B']]))).toBe(true);
        expect(pendingDoc.textContent).toBe('PXABS');
    });

    it('should preserve equal empty sections after removing the first section', () => {
        const {table} = customTable({sections: 'equal'});
        const original = table([[''], [''], ['']]);
        const {tr, pendingDoc} = cutAndCheckMapping(original, [0, 0], [0, 0], [2, 0], [1, 0]);

        expect(tr.doc.firstChild?.childCount).toBe(2);
        expect(pendingDoc.textContent).toBe('X');
    });

    it('should preserve body rows when promoting a row between equal required sections', () => {
        const {table} = customTable({sections: 'promote'});
        const original = table([['A'], ['A'], ['A']]);
        const {tr, pendingDoc} = cutAndCheckMapping(original, [0, 0], [0, 0], [2, 0], [1, 0]);

        expect(tr.doc.firstChild?.eq(table([['A'], ['A']]))).toBe(true);
        expect(pendingDoc.textContent).toBe('AXA');
    });

    it('should reject cell deletion ranges outside the table', () => {
        const {table, schema} = customTable({wrapped: true});
        const original = table([
            ['A', 'B'],
            ['C', 'D'],
        ]);
        const paragraph = schema.node('paragraph', null, schema.text('outside'));
        const doc = schema.node('doc', null, [original, paragraph]);
        const cells = geometry(original);
        const first = cells.cellAt(0, 0);
        const last = cells.cellAt(1, 0);
        const adapter = original.type.spec.tableMatrix;
        assert(first && last && adapter);
        const selection = TableCellSelection.create(doc, first.offset, last.offset);
        adapter.read = () => ({
            rows: readStructure(original).rows,
            cellRanges: new Map([
                [
                    first.offset,
                    {from: original.nodeSize, to: original.nodeSize + paragraph.nodeSize},
                ],
            ]),
        });
        const state = EditorState.create({doc, selection});

        expect(prepareMatrixCut(state, selection)).toBeNull();
    });

    it('should preserve following sections when cutting an optional leading section', () => {
        const {table} = customTable({sections: 'distinct'});
        const original = table([
            ['A', 'A'],
            ['A', 'A'],
            ['A', 'A'],
        ]);
        const {tr, pendingDoc} = cutAndCheckMapping(original, [0, 0], [0, 1], [1, 0], [0, 0]);

        expect(tr.doc.firstChild?.childCount).toBe(2);
        expect(tr.doc.firstChild?.child(0).eq(original.child(1))).toBe(true);
        expect(tr.doc.firstChild?.child(1).eq(original.child(2))).toBe(true);
        expect(pendingDoc.textContent).toBe('XAAAA');
    });
});

function cutAndCheckMapping(
    table: Node,
    start: number[],
    end: number[],
    keep: number[],
    expected: number[],
) {
    const doc = table.type.schema.node('doc', null, table);
    const cells = geometry(table);
    const anchor = cells.cellAt(start[0], start[1]);
    const head = cells.cellAt(end[0], end[1]);
    const kept = cells.cellAt(keep[0], keep[1]);
    assert(anchor && head && kept);
    const selection = TableCellSelection.create(doc, anchor.offset, head.offset);
    let state = EditorState.create({doc, selection, plugins: [history()]});
    const decorations = DecorationSet.create(doc, [
        Decoration.node(kept.offset, kept.offset + kept.node.nodeSize, {class: 'keep'}),
    ]);
    const pending = state.tr.insertText('X', kept.offset + 1).steps[0];
    const tr = prepareMatrixCut(state, selection);
    assert(tr);
    tr.doc.check();
    expect(tr.mapping.mapResult(kept.offset + 1).deleted).toBe(false);
    const result = geometry(tr.doc.child(0)).cellAt(expected[0], expected[1]);
    assert(result);
    expect(tr.mapping.map(kept.offset + 1)).toBe(result.offset + 1);
    const dispatch = (next: Transaction) => {
        state = state.apply(next);
    };
    dispatch(tr);
    expect(undo(state, dispatch)).toBe(true);
    expect(state.doc.eq(doc)).toBe(true);
    expect(state.selection.eq(selection)).toBe(true);
    expect(redo(state, dispatch)).toBe(true);
    expect(state.doc.eq(tr.doc)).toBe(true);
    expect(decorations.map(tr.mapping, tr.doc).find()).toHaveLength(1);
    const mapped = pending.map(tr.mapping);
    assert(mapped);
    const pendingDoc = mapped.apply(tr.doc).doc;
    assert(pendingDoc);
    return {tr, pendingDoc};
}

function customTable({
    wrapped = false,
    wrappedRows = false,
    sections = 'none',
}: {
    wrapped?: boolean;
    wrappedRows?: boolean;
    sections?: 'none' | 'distinct' | 'equal' | 'promote';
}) {
    const sectionContent = {
        none: wrappedRows ? 'row_wrapper+' : 'row+',
        distinct: 'head? body foot',
        equal: 'group+',
        promote: 'group group',
    }[sections];
    const schema: Schema = new Schema({
        nodes: {
            doc: {content: 'table paragraph?'},
            paragraph: {content: 'text*'},
            text: {},
            table: {
                content: sectionContent,
                tableGeometry: geometry,
                tableMatrix: {
                    read: readStructure,
                    cell: (_schema, input) => ({
                        type: schema.nodes.cell,
                        attrs: input.source.node.attrs,
                    }),
                    buildTable: (_schema, {rows, origin}) => {
                        const originalRows = readStructure(origin.table).rows;
                        const groups = new Map<Node, Node[]>();
                        const rowNodes = rows.map((cells, index) => {
                            const row = createRow(cells);
                            if (sections !== 'none') {
                                const previous = originalRows[origin.rows[index]];
                                const parent = origin.table.resolve(previous.from - 1).parent;
                                const siblings = groups.get(parent) ?? [];
                                siblings.push(row);
                                groups.set(parent, siblings);
                            }
                            return row;
                        });
                        let content = rowNodes;
                        if (sections === 'promote') {
                            content = [
                                schema.node('group', null, rowNodes[0]),
                                schema.node('group', null, rowNodes.slice(1)),
                            ];
                        } else if (sections !== 'none') {
                            content = Array.from(groups, ([group, children]) =>
                                group.type.create(group.attrs, children),
                            );
                        }
                        const result = schema.node('table', null, content);
                        return {
                            table: result,
                            rect: {top: 0, left: 0, bottom: rows.length, right: rows[0].length},
                        };
                    },
                },
            },
            group: {content: 'row+', isolating: true},
            head: {content: 'row+'},
            body: {content: 'row+'},
            foot: {content: 'row+'},
            row_wrapper: {content: 'prefix row suffix'},
            prefix: {content: 'text*'},
            suffix: {content: 'text*'},
            row: {content: wrapped ? 'wrapper+' : 'cell+'},
            wrapper: {content: 'cell'},
            cell: {content: 'text*'},
        },
    });
    return {schema, table};

    function createRow(cells: readonly Node[]) {
        const row = schema.node(
            'row',
            null,
            wrapped ? cells.map((cell) => schema.node('wrapper', null, cell)) : cells,
        );
        return wrappedRows
            ? schema.node('row_wrapper', null, [
                  schema.node('prefix', null, schema.text('P')),
                  row,
                  schema.node('suffix', null, schema.text('S')),
              ])
            : row;
    }

    function table(rows: string[][]) {
        const nodes = rows.map((cells) =>
            createRow(
                cells.map((text) =>
                    schema.node('cell', null, text ? schema.text(text) : undefined),
                ),
            ),
        );
        if (sections === 'promote') {
            return schema.node('table', null, [
                schema.node('group', null, nodes[0]),
                schema.node('group', null, nodes.slice(1)),
            ]);
        }
        const names = sections === 'equal' ? ['group', 'group', 'group'] : ['head', 'body', 'foot'];
        return schema.node(
            'table',
            null,
            sections === 'none'
                ? nodes
                : names.map((name, index) => schema.node(name, null, nodes[index])),
        );
    }
}

function readStructure(table: Node) {
    const rowType =
        table.type.schema.nodes[
            table.firstChild?.type.name === 'row_wrapper' ? 'row_wrapper' : 'row'
        ];
    const structure = readTableStructure(table, rowType);
    assert(structure);
    const cellRanges = new Map<number, TableRange>();
    table.descendants((node, offset) => {
        if (node.type.name === 'wrapper')
            cellRanges.set(offset + 2, {from: offset + 1, to: offset + 1 + node.nodeSize});
        return node.type.name !== 'cell';
    });
    return {...structure, cellRanges};
}

function geometry(table: Node) {
    const cells: MappedCell[] = [];
    let height = 0;
    let width = 0;
    table.descendants((row, offset) => {
        if (row.type.name !== 'row') return true;
        const top = height++;
        let left = 0;
        row.descendants((node, cellOffset) => {
            if (node.type.name !== 'cell') return true;
            cells.push({
                node,
                offset: offset + cellOffset + 2,
                rect: {top, left, bottom: top + 1, right: ++left},
            });
            return false;
        });
        width = left;
        return false;
    });
    return createTableGeometry(table, width, height, cells);
}
