import {type Attrs, type Node, type NodeSpec, Schema} from 'prosemirror-model';
import {EditorState} from 'prosemirror-state';
import {assert, describe, expect, it} from 'vitest';

import {getTableGeometry} from '../cell-selection/geometry';
import {TableCellSelection} from '../cell-selection/selection';

import {createTableAdapter} from './adapter';
import {createMatrixTable} from './create';
import {prepareMatrixCut} from './cut';
import {prepareMatrixPaste} from './paste';
import {extractTableMatrix} from './source';
import {resolveMatrixTarget} from './target';

describe('table adapter helper', () => {
    describe.each([false, true])('with body container=%s', (body) => {
        it('should keep rows covered by a merged cell in the selection content', () => {
            const schema = customSchema(body ? bodySpecs() : {});
            const merged = schema.node('cell', {rowspan: 2}, schema.text('keep'));
            const other = schema.node('cell', null, schema.text('outside'));
            const rows = [
                schema.node('row', null, [other, merged]),
                schema.node('row', {rowData: 'covered'}, other),
            ];
            const table = schema.node('table', null, body ? schema.node('body', null, rows) : rows);
            const {selection} = selectCells(schema.node('doc', null, table), 0, 1);

            const copy = selection.content().content.child(0);

            expect(getTableGeometry(copy)).toMatchObject({width: 1, height: 2});
            expect(copy.textContent).toBe('keep');
            expect(rowContainer(copy).child(1).attrs.rowData).toBe('covered');
        });

        it('should preserve table, body, row and cell metadata when copying a subrectangle', () => {
            const schema = customSchema(body ? bodySpecs() : {});
            const table = customTable(schema);
            const source = copySource(table, {top: 1, left: 0, bottom: 2, right: 1});
            const adapter = table.type.spec.tableMatrix;
            assert(adapter);

            const result = createMatrixTable(schema, adapter, source);

            assert(result);
            expect(result.table.attrs).toEqual(table.attrs);
            expect(rowContainer(result.table).attrs).toEqual(rowContainer(table).attrs);
            expect(rowContainer(result.table).firstChild?.attrs).toEqual({rowData: 'second'});
            expect(rowContainer(result.table).firstChild?.firstChild?.attrs.cellData).toEqual({
                label: 'C',
            });
            expect(result.table.textContent).toBe('C');
            result.table.check();
        });

        it('should paste source cell metadata while preserving destination table and row metadata', () => {
            const schema = customSchema(body ? bodySpecs() : {});
            const table = customTable(schema);
            const source = copySource(table, {top: 0, left: 0, bottom: 1, right: 1});
            const {state, selection} = selectCells(schema.node('doc', null, table), 1, 1);

            const tr = prepareMatrixPaste(state, source, resolveMatrixTarget(selection));

            assert(tr);
            const result = tr.doc.child(0);
            expect(result.attrs).toEqual(table.attrs);
            expect(rowContainer(result).attrs).toEqual(rowContainer(table).attrs);
            expect(rowContainer(result).lastChild?.attrs).toEqual({rowData: 'second'});
            expect(rowContainer(result).lastChild?.lastChild?.attrs.cellData).toEqual({label: 'A'});
            expect(rowContainer(result).firstChild).toBe(rowContainer(table).firstChild);
            expect(tr.doc.textContent).toBe('ABCA');
            tr.doc.check();
        });

        it('should preserve metadata of the remaining row when cutting the first row', () => {
            const schema = customSchema(body ? bodySpecs() : {});
            const table = customTable(schema);
            const {state, selection} = selectCells(schema.node('doc', null, table), 0, 0, 1);

            const tr = prepareMatrixCut(state, selection);

            assert(tr);
            const result = tr.doc.child(0);
            expect(result.attrs).toEqual(table.attrs);
            expect(rowContainer(result).attrs).toEqual(rowContainer(table).attrs);
            expect(rowContainer(result).firstChild?.attrs).toEqual({rowData: 'second'});
            expect(rowContainer(result).firstChild?.firstChild?.attrs.cellData).toEqual({
                label: 'C',
            });
            expect(tr.doc.textContent).toBe('CD');
            tr.doc.check();
        });
    });

    it('should copy and paste cells in a table configured with only node names', () => {
        const schema = new Schema({
            nodes: {
                doc: {content: 'customTable+'},
                text: {},
                customTable: {
                    content: 'customRow+',
                    ...createTableAdapter({
                        table: 'customTable',
                        row: 'customRow',
                        cell: 'customCell',
                    }),
                },
                customRow: {content: 'customCell+'},
                customCell: {content: 'text*'},
            },
        });
        const cell = (text: string) => schema.node('customCell', null, schema.text(text));
        const table = schema.node('customTable', null, [
            schema.node('customRow', null, [cell('A'), cell('B')]),
            schema.node('customRow', null, [cell('C'), cell('D')]),
        ]);
        const source = copySource(table, {top: 0, left: 0, bottom: 1, right: 1});
        const {state, selection} = selectCells(schema.node('doc', null, table), 1, 1);

        const tr = prepareMatrixPaste(state, source, resolveMatrixTarget(selection));

        assert(tr);
        expect(tr.doc.textContent).toBe('ABCA');
        expect(tr.doc.firstChild?.firstChild).toBe(table.firstChild);
        expect(tr.selection).toBeInstanceOf(TableCellSelection);
        tr.doc.check();
    });

    it('should preserve opaque table, row and merged cell attributes when copying', () => {
        const schema = customSchema();
        const table = schema.node('table', {tableData: {label: 'private'}}, [
            schema.node(
                'row',
                {rowData: 'first'},
                schema.node(
                    'cell',
                    {
                        rowspan: '2',
                        colspan: 2,
                        cellData: {alignmentToken: 'not-a-format'},
                    },
                    schema.text('A'),
                ),
            ),
            schema.node('row', {rowData: 'covered'}),
        ]);
        const source = copySource(table, {top: 0, left: 0, bottom: 2, right: 2});
        const adapter = table.type.spec.tableMatrix;
        assert(adapter);

        const result = createMatrixTable(schema, adapter, source);

        expect(result?.table.toJSON()).toEqual(table.toJSON());
        expect(result?.rect).toEqual({top: 0, left: 0, bottom: 2, right: 2});
    });

    it('should paste foreign content without requiring its unknown attributes', () => {
        const schema = customSchema();
        const foreign = foreignTable(schema, {foreignData: 'keep'});
        const source = copySource(foreign, {top: 0, left: 0, bottom: 1, right: 1});
        const target = customTable(schema);
        const {state, selection} = selectCells(schema.node('doc', null, target), 0, 0);

        const tr = prepareMatrixPaste(state, source, resolveMatrixTarget(selection));

        assert(tr);
        expect(tr.doc.childCount).toBe(1);
        expect(tr.doc.textContent).toBe('XBCD');
        expect(tr.doc.firstChild?.firstChild?.firstChild?.attrs.cellData).toBeNull();
    });

    it.each([
        {align: null, background: 'blue'},
        {align: 'left', background: null},
    ])('should preserve native cell attributes: %j', ({align, background}) => {
        const schema = customSchema({cell: styledCellSpec()});
        const table = schema.node(
            'table',
            null,
            schema.node('row', null, [
                schema.node(
                    'cell',
                    {align, background, cellData: {id: 'source'}},
                    schema.text('X'),
                ),
                schema.node(
                    'cell',
                    {align: 'right', background: 'yellow', cellData: 'target'},
                    schema.text('old'),
                ),
            ]),
        );
        const source = copySource(table, {top: 0, left: 0, bottom: 1, right: 1});
        const {state, selection} = selectCells(schema.node('doc', null, table), 0, 1);

        const tr = prepareMatrixPaste(state, source, resolveMatrixTarget(selection));

        expect(tr?.doc.firstChild?.firstChild?.lastChild?.attrs).toEqual({
            align,
            background,
            cellData: {id: 'source'},
        });
        expect(tr?.doc.textContent).toBe('XX');
    });

    it('should use defaults for new empty cells and rows', () => {
        const schema = customSchema({cell: styledCellSpec()});
        const cell = schema.node(
            'cell',
            {align: 'right', background: 'yellow', cellData: 'old'},
            schema.text('X'),
        );
        const row = schema.node('row', {rowData: 'old'}, [cell, cell]);
        const table = schema.node('table', null, [row, row]);
        const source = copySource(table, {top: 0, left: 0, bottom: 2, right: 2});
        const {state, selection} = selectCells(schema.node('doc', null, table), 1, 1);

        const tr = prepareMatrixPaste(state, source, resolveMatrixTarget(selection));

        assert(tr);
        const result = tr.doc.child(0);
        expect(getTableGeometry(result)).toMatchObject({width: 3, height: 3});
        expect(result.child(2).attrs.rowData).toBeNull();
        for (const empty of [result.child(0).child(2), result.child(2).child(0)]) {
            expect(empty.textContent).toBe('');
            expect(empty.attrs).toEqual({align: 'left', background: null, cellData: null});
        }
        expect(result.child(1).child(1).attrs.cellData).toBe('old');
        result.check();
    });

    it('should reject a span when the destination schema has no span attribute', () => {
        const adapter = createTableAdapter({
            table: 'plainTable',
            row: 'plainRow',
            cell: 'plainCell',
        });
        const schema = customSchema({
            plainTable: {content: 'plainRow+', group: 'block', ...adapter},
            plainRow: {content: 'plainCell+'},
            plainCell: {content: 'text*'},
        });
        const table = schema.node(
            'table',
            null,
            schema.node('row', null, schema.node('cell', {colspan: 2}, schema.text('X'))),
        );
        const source = copySource(table, {top: 0, left: 0, bottom: 1, right: 2});
        const target = schema.node(
            'plainTable',
            null,
            schema.node('plainRow', null, [schema.node('plainCell'), schema.node('plainCell')]),
        );
        const {state, selection} = selectCells(schema.node('doc', null, target), 0, 0);

        const tr = prepareMatrixPaste(state, source, resolveMatrixTarget(selection));

        assert(tr);
        expect(tr.doc.firstChild).toBe(target);
        expect(tr.doc.child(1).toJSON()).toEqual(table.toJSON());
    });

    it('should import HTML attributes by rule priority while keeping matrix spans', () => {
        const schema = customSchema({
            cell: {
                content: 'text*',
                attrs: {
                    align: {default: null},
                    background: {default: 'yellow'},
                    colspan: {default: 1},
                },
                toDOM: () => ['td', {style: 'background-color: yellow'}, 0],
                parseDOM: [
                    {tag: 'td', attrs: {align: 'left'}},
                    {tag: 'td', priority: 70, getAttrs: () => false},
                    {
                        tag: 'td',
                        priority: 60,
                        getAttrs: (dom) => ({
                            align: dom.style.textAlign,
                            background: dom.style.backgroundColor || null,
                            colspan: 99,
                        }),
                    },
                ],
            },
            foreignCell: {
                content: 'text*',
                attrs: {colspan: {default: 1}},
                toDOM: () => ['td', {style: 'text-align: right'}, 0],
            },
        });
        const table = foreignTable(schema, {colspan: 2});
        const source = copySource(table, {top: 0, left: 0, bottom: 1, right: 2});
        const {state, selection} = selectCells(schema.node('doc', null, customTable(schema)), 0, 0);

        const tr = prepareMatrixPaste(state, source, resolveMatrixTarget(selection));

        assert(tr);
        expect(tr.doc.textContent).toBe('XCD');
        expect(tr.doc.child(0).child(0).child(0).attrs).toEqual({
            align: 'right',
            background: null,
            colspan: 2,
        });
        tr.doc.check();
    });

    it.each([
        {tag: 'table[data-custom] td'},
        {tag: 'td', context: 'row/'},
        {tag: 'td', namespace: 'urn:other'},
    ])('should use default attributes when a cell rule does not match: %j', (rule) => {
        const schema = customSchema({
            cell: {
                content: 'text*',
                attrs: {align: {default: null}},
                parseDOM: [{...rule, attrs: {align: 'right'}}],
            },
            foreignCell: {content: 'text*', toDOM: () => ['td', 0]},
        });
        const table = foreignTable(schema);
        const source = copySource(table, {top: 0, left: 0, bottom: 1, right: 1});
        const {state, selection} = selectCells(schema.node('doc', null, customTable(schema)), 0, 0);

        const tr = prepareMatrixPaste(state, source, resolveMatrixTarget(selection));

        assert(tr);
        expect(tr.doc.textContent).toBe('XBCD');
        expect(tr.doc.child(0).child(0).child(0).attrs.align).toBeNull();
    });

    it('should reject a large span before allocating a grid', () => {
        const schema = customSchema();
        const table = schema.node(
            'table',
            null,
            schema.node('row', null, schema.node('cell', {colspan: 1_000_001})),
        );

        expect(getTableGeometry(table)).toBeNull();
    });

    it.each([0, 1])('should reject an incomplete row with %s cells', (count) => {
        const schema = customSchema();
        const cell = schema.node('cell');
        const table = schema.node('table', null, [
            schema.node('row', null, [cell, cell]),
            schema.node(
                'row',
                null,
                Array.from({length: count}, () => cell),
            ),
        ]);

        expect(getTableGeometry(table)).toBeNull();
    });
});

function bodySpecs(): Record<string, NodeSpec> {
    return {
        table: {
            content: 'body',
            group: 'block',
            attrs: {tableData: {default: null}},
            ...createTableAdapter({table: 'table', body: 'body', row: 'row', cell: 'cell'}),
        },
        body: {content: 'row+', attrs: {bodyData: {default: null}}},
    };
}

function customSchema(extra: Record<string, NodeSpec> = {}) {
    return new Schema({
        nodes: {
            doc: {content: 'block+'},
            text: {},
            table: {
                content: 'row+',
                group: 'block',
                attrs: {tableData: {default: null}},
                ...createTableAdapter({table: 'table', row: 'row', cell: 'cell'}),
            },
            row: {content: 'cell*', attrs: {rowData: {default: null}}},
            cell: {
                content: 'text*',
                attrs: {rowspan: {default: 1}, colspan: {default: 1}, cellData: {default: null}},
            },
            foreignTable: {
                content: 'foreignRow+',
                group: 'block',
                ...createTableAdapter({
                    table: 'foreignTable',
                    row: 'foreignRow',
                    cell: 'foreignCell',
                }),
            },
            foreignRow: {content: 'foreignCell+'},
            foreignCell: {content: 'text*', attrs: {foreignData: {default: null}}},
            ...extra,
        },
    });
}

function customTable(schema: Schema): Node {
    const rows = ['first', 'second'].map((rowData, index) =>
        schema.node(
            'row',
            {rowData},
            (index ? ['C', 'D'] : ['A', 'B']).map((text) =>
                schema.node('cell', {cellData: {label: text}}, schema.text(text)),
            ),
        ),
    );
    return schema.node(
        'table',
        {tableData: {label: 'table'}},
        schema.nodes.body ? schema.node('body', {bodyData: 'body'}, rows) : rows,
    );
}

function foreignTable(schema: Schema, attrs?: Attrs): Node {
    return schema.node(
        'foreignTable',
        null,
        schema.node('foreignRow', null, schema.node('foreignCell', attrs, schema.text('X'))),
    );
}

function rowContainer(table: Node): Node {
    return table.type.schema.nodes.body ? table.child(0) : table;
}

function copySource(table: Node, rect: {top: number; left: number; bottom: number; right: number}) {
    const geometry = getTableGeometry(table);
    assert(geometry);
    const source = extractTableMatrix(geometry, rect);
    assert(source);
    return source;
}

function selectCells(doc: Node, row: number, column: number, lastColumn = column) {
    const table = doc.firstChild;
    assert(table);
    const geometry = getTableGeometry(table);
    assert(geometry);
    const cell = geometry.cellAt(row, column);
    const last = geometry.cellAt(row, lastColumn);
    assert(cell && last);
    const selection = TableCellSelection.create(doc, cell.offset, last.offset);
    return {selection, state: EditorState.create({doc, selection})};
}

function styledCellSpec(): NodeSpec {
    return {
        content: 'text*',
        attrs: {align: {default: 'left'}, background: {default: null}, cellData: {default: null}},
        toDOM(node) {
            const element = document.createElement('td');
            element.setAttribute('data-kind', 'styled');
            element.style.textAlign = node.attrs.align ?? '';
            element.style.backgroundColor = node.attrs.background ?? '';
            return {dom: element, contentDOM: element};
        },
        parseDOM: [
            {
                tag: 'td[data-kind]',
                getAttrs: (dom) => ({
                    align: dom.style.textAlign || 'left',
                    background: dom.style.backgroundColor || null,
                    cellData: dom.getAttribute('data-id') || 'default-id',
                }),
            },
        ],
    };
}
