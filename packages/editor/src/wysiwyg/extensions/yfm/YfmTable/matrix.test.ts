import {type Attrs, DOMParser, Fragment, type Node, Schema, Slice} from 'prosemirror-model';
import {assert, describe, expect, it} from 'vitest';

import {ExtensionsManager} from '#core';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {Table} from 'src/wysiwyg/extensions/markdown/Table';
import {markdownTableMatrix} from 'src/wysiwyg/extensions/markdown/Table/matrix';
import {getTableGeometry} from 'src/wysiwyg/utils/table/cell-selection/geometry';
import {createMatrixCell, createMatrixTable} from 'src/wysiwyg/utils/table/matrix/create';
import {createBuildOrigin, serializeMatrixHtml} from 'src/wysiwyg/utils/table/matrix/html';
import {extractTableMatrix} from 'src/wysiwyg/utils/table/matrix/source';
import {TableDesc} from 'src/wysiwyg/utils/table/table-desc';

import {readValidMatrixSlice} from '../../../../../tests/utils';

import {yfmTableClipboard, yfmTableMatrix} from './matrix';

import {YfmTable} from './index';

const {schema, markupParser} = new ExtensionsManager({
    extensions: (builder) =>
        builder.use(BaseSchemaSpecs, {}).use(Table).use(YfmTable, {controls: false}),
}).buildDeps();

describe('YFM table matrix adapter', () => {
    it.each(['create', 'update'] as const)(
        'should %s a table directly without registered geometry',
        (operation) => {
            const custom = new Schema({
                nodes: schema.spec.nodes.update('yfm_table', {
                    ...schema.nodes.yfm_table.spec,
                    tableGeometry: undefined,
                }),
                marks: schema.spec.marks,
            });
            const table = custom.nodeFromJSON(
                createTable([createRow(createCell({colspan: '2'}))], {
                    'data-header-rows': 1,
                }).toJSON(),
            );

            const result = yfmTableMatrix.buildTable(custom, {
                operation,
                rows: [[table.child(0).child(0).child(0)]],
                origin: createBuildOrigin({table, rows: [0]}),
            });

            expect(result?.table.toJSON()).toEqual(table.toJSON());
            expect(result?.rect).toEqual({top: 0, left: 0, bottom: 1, right: 2});
        },
    );

    it.each([
        ['cell-align-top-right', 'right', 'top'],
        ['cell-align-middle-left', 'left', 'middle'],
        ['cell-align-middle-center', 'center', 'middle'],
        ['cell-align-middle-right', 'right', 'middle'],
        ['cell-align-bottom-center', 'center', 'bottom'],
        ['cell-align-center', 'center', 'middle'],
        ['cell-align-custom', '', ''],
    ])('should export %s to HTML and Markdown', (token, horizontal, vertical) => {
        const table = createTable([createRow(createCell({'data-cell-align': token}))]);
        const source = readValidMatrixSlice(new Slice(Fragment.from(table), 0, 0));
        const container = document.createElement('div');
        container.innerHTML = serializeMatrixHtml(source, schema, yfmTableClipboard);
        const td = container.querySelector('td')!;

        expect(td.style.textAlign).toBe(horizontal);
        expect(td.style.verticalAlign).toBe(vertical);
        expect(td.getAttribute('data-cell-align')).toBe(token);
        expect(createMatrixTable(schema, yfmTableMatrix, source)?.table.toJSON()).toEqual(
            table.toJSON(),
        );
        const markdown = createMatrixTable(schema, markdownTableMatrix, source);
        expect(markdown?.table.firstChild!.firstChild!.firstChild!.attrs['cell-align']).toBe(
            horizontal || 'left',
        );
    });

    it('should export independent alignment axes to HTML and Markdown', () => {
        const table = createTable([
            createRow(
                createCell({
                    'data-cell-align': 'cell-align-top-left',
                    'data-halign': 'end',
                    'data-valign': 'center',
                }),
            ),
        ]);
        const source = readValidMatrixSlice(new Slice(Fragment.from(table), 0, 0));
        const container = document.createElement('div');
        container.innerHTML = serializeMatrixHtml(source, schema, yfmTableClipboard);
        const td = container.querySelector('td');
        assert(td);
        expect(td.dataset.halign).toBe('end');
        expect(td.dataset.valign).toBe('center');
        expect(td.style.textAlign).toBe('end');
        expect(td.style.verticalAlign).toBe('middle');
        const markdown = createMatrixTable(schema, markdownTableMatrix, source);
        expect(markdown?.table.firstChild?.firstChild?.firstChild?.attrs['cell-align']).toBe(
            'right',
        );
    });

    it('should convert Markdown column alignment into a YFM cell', () => {
        const table = markupParser.parse('| H |\n| ---: |\n| A |').firstChild!;
        const source = extractTableMatrix(getTableGeometry(table)!, {
            top: 1,
            left: 0,
            bottom: 2,
            right: 1,
        })!;
        const result = createMatrixTable(schema, yfmTableMatrix, source)!.table;

        expect(result.firstChild!.firstChild!.firstChild!.attrs).toMatchObject({
            'data-halign': 'end',
            'data-valign': null,
        });
    });

    it.each([
        {attrs: {}, halign: 'start', valign: 'bottom', background: 'yellow-light'},
        {attrs: {'data-bg': 'blue'}, halign: 'start', valign: 'bottom', background: 'blue'},
        {
            attrs: {'data-bg': 'unknown'},
            halign: 'start',
            valign: 'bottom',
            background: 'yellow-light',
        },
        {
            attrs: {'data-cell-align': 'right'},
            halign: 'end',
            valign: 'bottom',
            background: 'yellow-light',
        },
        {
            attrs: {'data-cell-align': 'cell-align-top-right', 'data-valign': 'center'},
            halign: 'end',
            valign: 'center',
            background: 'yellow-light',
        },
    ])(
        'should merge native source formatting $attrs with the target',
        ({attrs, halign, valign, background}) => {
            const table = createTable([createRow(createCell(attrs))]);
            const source = readValidMatrixSlice(new Slice(Fragment.from(table), 0, 0));
            const target = createCell({
                'data-bg': 'yellow-light',
                'data-cell-align': 'cell-align-bottom-left',
            });
            const cell = createMatrixCell(schema, yfmTableMatrix, {
                source: source.cells[0],
                contributions: source.cells,
                origin: source,
                rect: source.cells[0].rect,
                target: {table: createTable([createRow(target)]), cell: target},
            });

            expect(cell?.attrs).toMatchObject({
                'data-bg': background,
                'data-halign': halign,
                'data-valign': valign,
            });
            expect(cell?.textContent).toBe('A');
        },
    );

    it('should merge Markdown horizontal alignment with target vertical alignment', () => {
        const table = markupParser.parse('| H |\n| ---: |\n| A |').firstChild;
        assert(table);
        const geometry = getTableGeometry(table);
        assert(geometry);
        const source = extractTableMatrix(geometry, {
            top: 1,
            left: 0,
            bottom: 2,
            right: 1,
        });
        assert(source);
        const target = createCell({
            'data-bg': 'yellow-light',
            'data-cell-align': 'cell-align-bottom-left',
        });
        const cell = createMatrixCell(schema, yfmTableMatrix, {
            source: source.cells[0],
            contributions: source.cells,
            origin: source,
            rect: source.cells[0].rect,
            target: {table: createTable([createRow(target)]), cell: target},
        });

        expect(cell?.attrs).toMatchObject({
            'data-bg': 'yellow-light',
            'data-halign': 'end',
            'data-valign': 'bottom',
        });
        expect(cell?.textContent).toBe('A');
    });

    it('should repair spans, row widths and header count after paste transforms', () => {
        const table = createTable(
            [
                createRow(createCell({rowspan: '5', colspan: '2'})),
                createRow(createCell(), createCell()),
            ],
            {'data-header-rows': '99'},
        );
        const source = readValidMatrixSlice(new Slice(Fragment.from(table), 0, 0));
        expect(source.width).toBe(2);
        expect(source.height).toBe(2);
        expect(source.table.attrs['data-header-rows']).toBe(2);
        expect(source.cells.map((cell) => cell.node.textContent)).toEqual(['A', '', 'A', 'A']);
        expect(
            source.cells.every(
                (cell) =>
                    cell.rect.right - cell.rect.left === 1 &&
                    cell.rect.bottom - cell.rect.top === 1,
            ),
        ).toBe(true);
    });

    it('should pad a short HTML row without moving cells covered by a span', () => {
        const dom = document.createElement('div');
        dom.innerHTML =
            '<table><tr><td rowspan="2" colspan="2">A</td><td>B</td></tr>' +
            '<tr><td>C</td></tr><tr><td>D</td></tr></table>';
        const slice = new Slice(DOMParser.fromSchema(schema).parse(dom).content, 0, 0);

        const source = readValidMatrixSlice(slice);
        const snapshot = createMatrixTable(schema, yfmTableMatrix, source);
        assert(snapshot);
        const geometry = getTableGeometry(snapshot.table);
        assert(geometry);
        expect(geometry.cellAt(0, 0)?.rect).toEqual({top: 0, left: 0, bottom: 2, right: 2});
        expect(geometry.cellAt(1, 2)?.node.textContent).toBe('C');
        expect(snapshot.table.textContent).toBe('ABCD');
        expect(snapshot.table.child(0).child(2).childCount).toBe(3);
        const firstEmptyCell = source.table.child(0).child(2).child(1);
        expect(TableDesc.create(source.table)?.getCellInfo(firstEmptyCell)?.column).toBe(1);
    });

    it.each(['1001', '1500', '1000000000'])(
        'should refuse an unsupported colspan=%s before building geometry',
        (colspan) => {
            const table = createTable([createRow(createCell({colspan}))]);
            expect(yfmTableClipboard.readSlice(new Slice(Fragment.from(table), 0, 0))).toBe(
                'invalid',
            );
            expect(getTableGeometry(table)).toBeNull();
        },
    );

    it('should preserve whitespace spans from paste transforms', () => {
        const table = createTable([createRow(createCell({colspan: ' 2 '}))]);

        const source = readValidMatrixSlice(new Slice(Fragment.from(table), 0, 0));

        expect(source.width).toBe(2);
        expect(source.cells).toHaveLength(1);
    });

    it('should keep a valid merged 101 by 101 table available to document geometry and clipboard', () => {
        const table = createTable([
            createRow(createCell({colspan: '101', rowspan: '101'})),
            ...Array.from({length: 100}, () => createRow()),
        ]);
        const geometry = getTableGeometry(table)!;
        const source = readValidMatrixSlice(new Slice(Fragment.from(table), 0, 0));
        expect(geometry.width).toBe(101);
        expect(geometry.height).toBe(101);
        expect(source.width).toBe(101);
        expect(source.height).toBe(101);
        expect(source.cells).toHaveLength(1);
    });

    it.each([1, 101])('should limit the number of padded cells with colspan=%i', (colspan) => {
        const first = Array.from({length: 101 / colspan}, () => createCell({colspan}));
        const table = createTable([
            createRow(...first),
            ...Array.from({length: 100}, () => createRow()),
        ]);
        expect(yfmTableClipboard.readSlice(new Slice(Fragment.from(table), 0, 0))).toBe('invalid');
    });

    it.each([false, true])('should refuse multiple table bodies when nested=%s', (nested) => {
        const first = createTable([createRow(createCell())]);
        const second = createTable([
            createRow(createCell(null, schema.node('paragraph', null, schema.text('B')))),
        ]);
        const invalid = first.copy(first.content.append(second.content));
        const table = nested ? createTable([createRow(createCell(null, invalid))]) : invalid;

        expect(table.textContent).toBe('AB');
        expect(yfmTableClipboard.readSlice(new Slice(Fragment.from(table), 0, 0))).toBe('invalid');
    });

    it.each([
        {bg: 'custom', rowspan: null},
        {bg: null, rowspan: '3'},
    ])('should repair nested YFM cells with bg=$bg and rowspan=$rowspan', ({bg, rowspan}) => {
        function nestedTable(background: string | null, innerSpan: string | null) {
            const attrs = {'data-bg': background, 'data-halign': 'end', 'data-valign': 'center'};
            const nested = createTable([createRow(createCell({...attrs, rowspan: innerSpan}))]);
            return createTable([createRow(createCell(attrs, nested))]);
        }
        const table = nestedTable(bg, rowspan);
        const source = readValidMatrixSlice(new Slice(Fragment.from(table), 0, 0));
        expect(getTableGeometry(source.cells[0].node.child(0))).toMatchObject({
            width: 1,
            height: 1,
        });
        expect(createMatrixTable(schema, yfmTableMatrix, source)?.table).toMatchNode(
            nestedTable(null, null),
        );
    });

    it('should preserve a nested Markdown table as a YFM table through HTML', () => {
        const markdown = markupParser.parse('| H |\n| ---: |\n| B |').firstChild!;
        const table = createTable([createRow(createCell(null, markdown))]);
        const source = extractTableMatrix(getTableGeometry(table)!, {
            top: 0,
            left: 0,
            bottom: 1,
            right: 1,
        })!;
        const element = document.createElement('div');
        element.innerHTML = serializeMatrixHtml(source, schema, yfmTableClipboard);
        const outer = DOMParser.fromSchema(schema).parse(element).firstChild!;
        const nested = getTableGeometry(outer)!.cellAt(0, 0)!.node.firstChild!;
        expect(nested.type.name).toBe('yfm_table');
        expect(nested.attrs['data-header-rows']).toBe(1);
        expect(getTableGeometry(nested)?.height).toBe(2);
        expect(nested.textContent).toBe('HB');
        expect(getTableGeometry(nested)?.cellAt(1, 0)?.node.attrs).toMatchObject({
            'data-halign': 'end',
            'data-valign': null,
        });
    });

    it('should preserve covered rows, header count, content and cell attributes', () => {
        const table = createTable(
            [
                createRow(
                    createCell({
                        rowspan: '2',
                        colspan: '2',
                        'data-bg': 'red',
                        'data-halign': 'center',
                        'data-valign': 'bottom',
                    }),
                ),
                createRow(),
            ],
            {'data-header-rows': 1},
        );
        const source = extractTableMatrix(getTableGeometry(table)!, {
            top: 0,
            left: 0,
            bottom: 2,
            right: 2,
        })!;

        const snapshot = createMatrixTable(schema, yfmTableMatrix, source)!;

        expect(snapshot.table.toJSON()).toEqual(table.toJSON());
        const element = document.createElement('div');
        element.innerHTML = serializeMatrixHtml(source, schema, yfmTableClipboard);
        const parsed = DOMParser.fromSchema(schema).parse(element).firstChild!;
        expect(parsed.toJSON()).toEqual(table.toJSON());
        expect(element.querySelectorAll('tbody')).toHaveLength(1);
        expect(element.querySelector('thead')).toBeNull();
        expect(source.cells).toHaveLength(1);
        expect(source.rows).toEqual([0, 1]);
        expect(snapshot.rect).toEqual({top: 0, left: 0, bottom: 2, right: 2});
        snapshot.table.check();
    });
});

function createTable(rows: Node[], attrs?: Attrs): Node {
    return schema.node('yfm_table', attrs, schema.node('yfm_tbody', null, rows));
}

function createRow(...cells: Node[]): Node {
    return schema.node('yfm_tr', null, cells);
}

function createCell(
    attrs: Attrs | null = null,
    content = schema.node('paragraph', null, schema.text('A')),
): Node {
    return schema.node('yfm_td', attrs, content);
}
