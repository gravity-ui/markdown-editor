import {history, undo} from 'prosemirror-history';
import {type Attrs, type Node, Schema} from 'prosemirror-model';
import {EditorState, Selection, TextSelection} from 'prosemirror-state';
import {EditorView} from 'prosemirror-view';
import {describe, expect, it} from 'vitest';

import {ExtensionsManager} from '#core';
import {BaseNode, BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {Table} from 'src/wysiwyg/extensions/markdown/Table';
import {setCellRightAlign} from 'src/wysiwyg/extensions/markdown/Table/actions/cellAlign';
import {TableAttrs, TableNode} from 'src/wysiwyg/extensions/markdown/Table/const';
import {YfmTable} from 'src/wysiwyg/extensions/yfm/YfmTable';
import {YfmTableNode} from 'src/wysiwyg/extensions/yfm/YfmTable/YfmTableSpecs/const';
import {getTableGeometry} from 'src/wysiwyg/utils/table/cell-selection/geometry';
import {
    TableCellSelection,
    clearSelectedCells,
    findTableCell,
} from 'src/wysiwyg/utils/table/cell-selection/selection';

const {schema, markupParser} = new ExtensionsManager({
    extensions: (builder) =>
        builder.use(BaseSchemaSpecs, {}).use(Table).use(YfmTable, {controls: false}),
}).buildDeps();

describe('TableCellSelection with table extensions', () => {
    it('should preserve a merged head and its attributes when replacing selected cells', () => {
        const attrs = {rowspan: '2', colspan: '2', 'data-bg': 'red', 'data-cell-align': 'center'};
        const table = yfmTable(
            yfmRow(yfmCell('head', attrs), yfmCell('other')),
            yfmRow(yfmCell('last')),
        );
        const doc = schema.node(BaseNode.Doc, null, table);
        const geometry = getTableGeometry(table)!;
        const selection = TableCellSelection.create(
            doc,
            geometry.cellAt(1, 2)!.offset,
            geometry.cellAt(0, 0)!.offset,
        );
        const state = EditorState.create({doc, selection});

        const tr = state.tr.insertText('new');

        const expected = schema.node(
            BaseNode.Doc,
            null,
            yfmTable(yfmRow(yfmCell('new', attrs), yfmCell('')), yfmRow(yfmCell(''))),
        );
        expect(tr.doc.toJSON()).toEqual(expected.toJSON());
    });

    it('should preserve Markdown head alignment when replacing selected cells', () => {
        const doc = markupParser.parse('| H1 | H2 |\n| --- | ---: |\n| first | head |');
        const geometry = getTableGeometry(doc.firstChild!)!;
        const selection = TableCellSelection.create(
            doc,
            geometry.cellAt(1, 0)!.offset,
            geometry.cellAt(1, 1)!.offset,
        );
        const state = EditorState.create({doc, selection});

        const tr = state.tr.insertText('new');

        const expected = markupParser.parse('| H1 | H2 |\n| --- | ---: |\n| | new |');
        expect(tr.doc.toJSON()).toEqual(expected.toJSON());
    });

    it('should keep the exact anchor and head in bookmarks when a span makes the rectangle cover all rows', () => {
        const table = yfmTable(
            yfmRow(yfmCell('a', {rowspan: 2, colspan: 2}), yfmCell('b')),
            yfmRow(yfmCell('c')),
        );
        const doc = schema.node(BaseNode.Doc, null, table);
        const geometry = getTableGeometry(table)!;
        const anchor = geometry.cellAt(0, 0)!.offset;
        const head = geometry.cellAt(0, 2)!.offset;
        for (const positions of [
            [anchor, head],
            [head, anchor],
        ]) {
            const selection = TableCellSelection.create(doc, positions[0], positions[1]);
            expect(selection.isRowSelection()).toBe(true);
            expect(selection.isColSelection()).toBe(true);
            expect(selection.getBookmark().resolve(doc).eq(selection)).toBe(true);
            expect(Selection.fromJSON(doc, selection.toJSON()).eq(selection)).toBe(true);
        }
    });

    it('should expand reverse selections to merged owners and preserve all cell attributes on clear', () => {
        const attrs = {
            rowspan: '2',
            colspan: '2',
            'data-bg': 'red',
            'data-halign': 'end',
            'data-valign': 'bottom',
        };
        const table = yfmTable(yfmRow(yfmCell('a', attrs), yfmCell('b')), yfmRow(yfmCell('c')));
        const doc = schema.node(BaseNode.Doc, null, table);
        const geometry = getTableGeometry(table)!;
        let state = EditorState.create({
            doc,
            selection: TableCellSelection.create(
                doc,
                geometry.cellAt(1, 2)!.offset,
                geometry.cellAt(0, 0)!.offset,
            ),
        });
        expect(state.selection.ranges).toHaveLength(3);
        clearSelectedCells(state, (tr) => {
            state = state.apply(tr);
        });
        expect(state.doc.textContent).toBe('');
        const selected = state.selection as TableCellSelection;
        expect(selected.geometry.cellAt(0, 0)!.node.attrs).toEqual(
            geometry.cellAt(0, 0)?.node.attrs,
        );
        expect(selected.ranges).toHaveLength(3);
        expect(selected.$anchorCell.pos).toBeGreaterThan(selected.$headCell.pos);
        state.doc.check();
    });

    it('should clear Markdown header/body cells without changing their types or alignment', () => {
        const table = markdownTable();
        const doc = schema.node(BaseNode.Doc, null, table);
        const geometry = getTableGeometry(table)!;
        let state = EditorState.create({
            doc,
            selection: TableCellSelection.create(
                doc,
                geometry.cellAt(0, 1)!.offset,
                geometry.cellAt(1, 1)!.offset,
            ),
        });
        clearSelectedCells(state, (tr) => {
            state = state.apply(tr);
        });
        const selected = state.selection as TableCellSelection;
        expect(selected.geometry.cellAt(0, 1)!.node.type.name).toBe(TableNode.HeaderCell);
        expect(selected.geometry.cellAt(1, 1)!.node.type.name).toBe(TableNode.DataCell);
        expect(selected.geometry.cellAt(0, 1)!.node.attrs[TableAttrs.CellAlign]).toBe('right');
        expect(selected.geometry.cellAt(1, 1)!.node.attrs[TableAttrs.CellAlign]).toBe('center');
        expect(selected.geometry.cellAt(0, 1)!.node.content.size).toBe(0);
        expect(state.doc.textContent).toBe('h1a');
        state.doc.check();
    });

    it.each([false, true])(
        'should retain cell selection and bookmarks when aligning a Markdown column (empty=%s)',
        (empty) => {
            const table = markdownTable(empty);
            const doc = schema.node(BaseNode.Doc, null, table);
            const geometry = getTableGeometry(table)!;
            const selection = TableCellSelection.create(
                doc,
                geometry.cellAt(0, 1)!.offset,
                geometry.cellAt(1, 1)!.offset,
            );
            let state = EditorState.create({doc, selection, plugins: [history()]});
            const view = new EditorView(null, {state});
            setCellRightAlign.run(
                state,
                (tr) => {
                    expect(
                        selection.getBookmark().map(tr.mapping).resolve(tr.doc).eq(selection),
                    ).toBe(true);
                    state = state.apply(tr);
                },
                view,
            );
            view.destroy();
            expect(state.selection.eq(selection)).toBe(true);
            expect(
                getTableGeometry(state.doc.firstChild!)!.cellAt(1, 1)!.node.attrs[
                    TableAttrs.CellAlign
                ],
            ).toBe('right');
            state.doc.check();
            undo(state, (tr) => {
                state = state.apply(tr);
            });
            expect(state.doc.eq(doc)).toBe(true);
            expect(state.selection.eq(selection)).toBe(true);
        },
    );

    it('should keep a merged YFM head selected when its attributes change', () => {
        const table = yfmTable(
            yfmRow(yfmCell('a', {rowspan: 2, colspan: 2}), yfmCell('b')),
            yfmRow(yfmCell('c')),
        );
        const doc = schema.node(BaseNode.Doc, null, table);
        const geometry = getTableGeometry(table)!;
        const head = geometry.cellAt(0, 0)!;
        const selection = TableCellSelection.create(
            doc,
            geometry.cellAt(1, 2)!.offset,
            head.offset,
        );
        const tr = EditorState.create({doc, selection}).tr.setNodeMarkup(head.offset, undefined, {
            ...head.node.attrs,
            'data-bg': 'blue',
        });
        expect(tr.selection.eq(selection)).toBe(true);
        expect(selection.getBookmark().map(tr.mapping).resolve(tr.doc).eq(selection)).toBe(true);
        expect(getTableGeometry(tr.doc.firstChild!)!.cellAt(0, 0)!.node.attrs).toMatchObject({
            rowspan: 2,
            colspan: 2,
            'data-bg': 'blue',
        });
        tr.doc.check();
    });

    it('should keep the rectangle after an incoming merge preserves both endpoints', () => {
        const table = yfmTable(
            yfmRow(yfmCell('a'), yfmCell('b')),
            yfmRow(yfmCell('c'), yfmCell('d')),
        );
        const doc = schema.node(BaseNode.Doc, null, [table, paragraph('tail')]);
        const geometry = getTableGeometry(table)!;
        const selection = TableCellSelection.create(
            doc,
            geometry.cellAt(0, 0)!.offset,
            geometry.cellAt(1, 1)!.offset,
        );
        const state = EditorState.create({doc, selection});
        const tr = mergeFirstRowCells(state);
        const merged = state.apply(tr);
        expect(merged.doc.textContent).toBe('abcdtail');
        expect(merged.selection).toBeInstanceOf(TableCellSelection);
        expect((merged.selection as TableCellSelection).rect).toEqual({
            top: 0,
            bottom: 2,
            left: 0,
            right: 2,
        });
        expect(merged.selection.ranges).toHaveLength(3);
        expect(
            selection.getBookmark().map(tr.mapping).resolve(merged.doc).eq(merged.selection),
        ).toBe(true);
        merged.doc.check();
        const typed = merged.tr.insertText('x');
        expect(typed.doc.textContent).toBe('xtail');
        expect(getTableGeometry(typed.doc.firstChild!)).not.toBeNull();
        typed.doc.check();
    });

    it.each([false, true])(
        'should fall back to a text cursor when a merge removes an endpoint (owner selected=%s)',
        (ownerSelected) => {
            const table = yfmTable(
                yfmRow(yfmCell('a'), yfmCell('b')),
                yfmRow(yfmCell('c'), yfmCell('d')),
            );
            const doc = schema.node(BaseNode.Doc, null, [table, paragraph('tail')]);
            const geometry = getTableGeometry(table)!;
            const selection = TableCellSelection.create(
                doc,
                geometry.cellAt(0, ownerSelected ? 0 : 1)!.offset,
                geometry.cellAt(0, 1)!.offset,
            );
            const state = EditorState.create({doc, selection});
            const tr = mergeFirstRowCells(state);
            const merged = state.apply(tr);
            expect(merged.doc.textContent).toBe('abcdtail');
            expect(merged.selection).toBeInstanceOf(TextSelection);
            expect(merged.selection.empty).toBe(true);
            expect(
                selection.getBookmark().map(tr.mapping).resolve(merged.doc).eq(merged.selection),
            ).toBe(true);
            merged.doc.check();
            const typed = merged.tr.insertText('x');
            expect(typed.doc.textContent.replace('x', '')).toBe('abcdtail');
            expect(getTableGeometry(typed.doc.firstChild!)).not.toBeNull();
            typed.doc.check();
        },
    );

    it('should fall back to text after selected YFM cells are deleted', () => {
        const table = yfmTable(
            yfmRow(yfmCell('a'), yfmCell('b')),
            yfmRow(yfmCell('c'), yfmCell('d')),
        );
        const doc = schema.node(BaseNode.Doc, null, table);
        const geometry = getTableGeometry(table)!;
        const first = geometry.cellAt(0, 1)!;
        const last = geometry.cellAt(1, 1)!;
        const selection = TableCellSelection.create(doc, first.offset, last.offset);
        const tr = EditorState.create({doc, selection}).tr;
        tr.delete(last.offset, last.offset + last.node.nodeSize);
        tr.delete(first.offset, first.offset + first.node.nodeSize);
        expect(tr.selection).toBeInstanceOf(TextSelection);
        expect(selection.getBookmark().map(tr.mapping).resolve(tr.doc)).toBeInstanceOf(
            TextSelection,
        );
        expect(getTableGeometry(tr.doc.firstChild!)!.width).toBe(1);
        tr.doc.check();
    });

    it.each([
        [0, 'h1h2'],
        [1, 'ab'],
    ] as const)(
        'should copy Markdown row %i with an empty row in the required section',
        (row, text) => {
            const table = markdownTable();
            const copy = copyCells(table, [row, 0], [row, 1]);
            const selectedCell = table.child(row).child(0).child(1);
            expect(copy.textContent).toBe(text);
            const result = getTableGeometry(copy);
            expect(result?.width).toBe(2);
            expect(result?.cellAt(0, 1)?.node.type.name).toBe(TableNode.HeaderCell);
            expect(result?.cellAt(1, 1)?.node.type.name).toBe(TableNode.DataCell);
            expect(result?.cellAt(row, 1)?.node.eq(selectedCell)).toBe(true);
            expect(result?.cellAt(1 - row, 1)?.node.attrs[TableAttrs.CellAlign]).toBe(
                selectedCell.attrs[TableAttrs.CellAlign],
            );
        },
    );

    it('should keep required attributes on generated Markdown cells and reset optional metadata', () => {
        const spec = schema.nodes[TableNode.HeaderCell].spec;
        const custom = new Schema({
            ...schema.spec,
            nodes: schema.spec.nodes.update(TableNode.HeaderCell, {
                ...spec,
                attrs: {...spec.attrs, key: {}, note: {default: null}},
            }),
        });
        const json = markdownTable().toJSON();
        for (const [column, cell] of json.content[0].content[0].content.entries()) {
            cell.attrs = {...cell.attrs, key: column, note: 'unselected'};
        }
        const copy = copyCells(custom.nodeFromJSON(json), [1, 1]);
        expect(getTableGeometry(copy)?.cellAt(0, 0)?.node.attrs).toMatchObject({
            key: 1,
            note: null,
            [TableAttrs.CellAlign]: 'center',
        });
    });

    it('should copy a YFM rowspan with its covered row and only the selected cells', () => {
        const merged = yfmCell('selected', {rowspan: 2, 'data-bg': 'blue'});
        const body = yfmTable(
            yfmRow(yfmCell('header'), yfmCell('header')),
            yfmRow(merged, yfmCell('outside')),
            yfmRow(yfmCell('outside')),
        ).child(0);
        const table = schema.node(YfmTableNode.Table, {'data-header-rows': 1}, body);
        const copy = copyCells(table, [1, 0]);
        expect(copy.eq(yfmTable(yfmRow(merged), yfmRow()))).toBe(true);
        expect(getTableGeometry(copy)?.height).toBe(2);
    });

    it.each([0, 1])(
        'should copy only the selected outer cell with nested content (cell=%s)',
        (index) => {
            const cells = [
                schema.node(YfmTableNode.Cell, {'data-bg': 'red'}, [
                    paragraph('before'),
                    markdownTable(),
                ]),
                schema.node(YfmTableNode.Cell, null, [markdownTable(), paragraph('after')]),
            ];
            const table = yfmTable(yfmRow(...cells));
            const doc = schema.node(BaseNode.Doc, null, table);
            const geometry = getTableGeometry(table)!;
            const selection = TableCellSelection.create(doc, geometry.cellAt(0, index)!.offset);

            expect(selection.content().content.firstChild!.eq(yfmTable(yfmRow(cells[index])))).toBe(
                true,
            );
        },
    );

    it('should copy cells from a nested table without outer wrappers', () => {
        const inner = markdownTable();
        const outer = yfmTable(
            yfmRow(schema.node(YfmTableNode.Cell, null, [paragraph('before'), inner])),
        );
        const doc = schema.node(BaseNode.Doc, null, outer);
        let innerPos = 0;
        doc.descendants((node, pos) => {
            if (node === inner) innerPos = pos;
        });
        const geometry = getTableGeometry(inner)!;
        const selection = TableCellSelection.create(
            doc,
            innerPos + geometry.cellAt(0, 0)!.offset,
            innerPos + geometry.cellAt(1, 1)!.offset,
        );

        expect(selection.content().content.firstChild!.eq(inner)).toBe(true);
    });

    it('should copy each merged cell once and preserve its spans', () => {
        const table = yfmTable(
            yfmRow(yfmCell('a', {rowspan: 2, colspan: 2}), yfmCell('b')),
            yfmRow(yfmCell('c')),
        );
        expect(copyCells(table, [0, 0], [1, 2]).eq(table)).toBe(true);
    });

    it('should clear an inner Markdown selection without changing the surrounding YFM cells', () => {
        const inner = markdownTable();
        const table = yfmTable(
            yfmRow(
                schema.node(YfmTableNode.Cell, null, [
                    paragraph('before'),
                    inner,
                    paragraph('after'),
                ]),
                yfmCell('outside'),
            ),
        );
        const doc = schema.node(BaseNode.Doc, null, table);
        let innerPos = 0;
        doc.descendants((node, pos) => {
            if (node === inner) innerPos = pos;
        });
        const geometry = getTableGeometry(inner)!;
        let state = EditorState.create({
            doc,
            selection: TableCellSelection.create(
                doc,
                innerPos + geometry.cellAt(0, 0)!.offset,
                innerPos + geometry.cellAt(1, 1)!.offset,
            ),
        });
        clearSelectedCells(state, (tr) => {
            state = state.apply(tr);
        });
        expect(state.doc.textContent).toBe('beforeafteroutside');
        expect((state.selection as TableCellSelection).tablePos).toBe(innerPos);
        expect(findTableCell(state.selection.$head, 0)!.cell.node.textContent).toBe('beforeafter');
        state.doc.check();
    });

    it('should not resolve an invalid inner table as a cell of the outer table', () => {
        const valid = markdownTable();
        const inner = schema.node(TableNode.Table, null, [
            valid.child(0),
            schema.node(
                TableNode.Body,
                null,
                schema.node(TableNode.Row, null, valid.child(1).child(0).child(0)),
            ),
        ]);
        const outer = yfmTable(yfmRow(schema.node(YfmTableNode.Cell, null, inner)));
        const doc = schema.node(BaseNode.Doc, null, outer);
        let innerPos = 0;
        doc.descendants((node, pos) => {
            if (node === inner) innerPos = pos;
        });
        const inside = doc.resolve(innerPos + 4);
        expect(findTableCell(inside)).toBeNull();
        expect(findTableCell(inside, 0)?.cell.offset).toBe(3);
    });

    it('should not resolve an inner table section boundary as an outer cell', () => {
        const inner = markdownTable();
        const outer = yfmTable(yfmRow(schema.node(YfmTableNode.Cell, null, inner)));
        const doc = schema.node(BaseNode.Doc, null, outer);
        let innerPos = 0;
        doc.descendants((node, pos) => {
            if (node === inner) innerPos = pos;
        });
        const boundary = doc.resolve(innerPos + 1);
        expect(findTableCell(boundary)).toBeNull();
        expect(findTableCell(boundary, 0)?.cell.offset).toBe(3);
    });

    it('should clear an outer YFM selection including nested Markdown content', () => {
        const table = yfmTable(
            yfmRow(
                schema.node(YfmTableNode.Cell, {'data-bg': 'blue'}, markdownTable()),
                yfmCell('outside'),
            ),
        );
        const doc = schema.node(BaseNode.Doc, null, table);
        const geometry = getTableGeometry(table)!;
        let state = EditorState.create({
            doc,
            selection: TableCellSelection.create(doc, geometry.cellAt(0, 0)!.offset),
        });
        clearSelectedCells(state, (tr) => {
            state = state.apply(tr);
        });
        const first = (state.selection as TableCellSelection).geometry.cellAt(0, 0)!.node;
        expect(first.attrs['data-bg']).toBe('blue');
        expect(first.childCount).toBe(1);
        expect(first.firstChild!.type.name).toBe(BaseNode.Paragraph);
        expect(state.doc.textContent).toBe('outside');
        state.doc.check();
    });
});

function copyCells(table: Node, anchor: [number, number], head = anchor): Node {
    const doc = table.type.schema.topNodeType.create(null, table);
    const geometry = getTableGeometry(table);
    const first = geometry?.cellAt(...anchor);
    const last = geometry?.cellAt(...head);
    if (!first || !last) throw new RangeError('Missing test cells');
    const selection = TableCellSelection.create(doc, first.offset, last.offset);
    const copy = selection.content().content.child(0);
    copy.check();
    return copy;
}

function paragraph(text: string): Node {
    return schema.node(BaseNode.Paragraph, null, text ? schema.text(text) : undefined);
}

function yfmCell(text: string, attrs?: Attrs): Node {
    return schema.node(YfmTableNode.Cell, attrs, paragraph(text));
}

function yfmRow(...cells: Node[]): Node {
    return schema.node(YfmTableNode.Row, null, cells);
}

function yfmTable(...rows: Node[]): Node {
    return schema.node(YfmTableNode.Table, null, schema.node(YfmTableNode.Body, null, rows));
}

function markdownTable(empty = false): Node {
    const cell = (type: TableNode, align: string, text: string) =>
        schema.node(type, {[TableAttrs.CellAlign]: align}, empty ? undefined : schema.text(text));
    const head = schema.node(TableNode.Row, null, [
        cell(TableNode.HeaderCell, 'left', 'h1'),
        cell(TableNode.HeaderCell, 'right', 'h2'),
    ]);
    const body = schema.node(TableNode.Row, null, [
        cell(TableNode.DataCell, 'left', 'a'),
        cell(TableNode.DataCell, 'center', 'b'),
    ]);
    return schema.node(TableNode.Table, null, [
        schema.node(TableNode.Head, null, head),
        schema.node(TableNode.Body, null, body),
    ]);
}

function mergeFirstRowCells(state: EditorState) {
    const geometry = getTableGeometry(state.doc.firstChild!)!;
    const owner = geometry.cellAt(0, 0)!;
    const removed = geometry.cellAt(0, 1)!;
    const tr = state.tr.setNodeMarkup(owner.offset, undefined, {...owner.node.attrs, colspan: 2});
    tr.insert(owner.offset + owner.node.nodeSize - 1, removed.node.content);
    tr.delete(
        tr.mapping.map(removed.offset),
        tr.mapping.map(removed.offset + removed.node.nodeSize),
    );
    return tr;
}
