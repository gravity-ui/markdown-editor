import {type Attrs, Fragment, Schema, Slice} from 'prosemirror-model';
import {assert, describe, expect, it} from 'vitest';

import {ExtensionsManager} from '#core';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {Bold, boldMarkName} from 'src/wysiwyg/extensions/markdown/Bold';
import {BreaksSpecs} from 'src/wysiwyg/extensions/markdown/Breaks';
import {Table} from 'src/wysiwyg/extensions/markdown/Table';
import {markdownTableMatrix} from 'src/wysiwyg/extensions/markdown/Table/matrix';
import {YfmTable} from 'src/wysiwyg/extensions/yfm/YfmTable';
import {yfmTableMatrix} from 'src/wysiwyg/extensions/yfm/YfmTable/matrix';
import {getTableGeometry} from 'src/wysiwyg/utils/table/cell-selection/geometry';
import {createTableAdapter} from 'src/wysiwyg/utils/table/matrix/adapter';
import {createMatrixCell, createMatrixTable} from 'src/wysiwyg/utils/table/matrix/create';
import {extractTableMatrix} from 'src/wysiwyg/utils/table/matrix/source';
import type {TableMatrixCell, TableMatrixSource} from 'src/wysiwyg/utils/table/matrix/types';

import {readValidMatrixSlice} from '../../../utils';

const {schema, markupParser} = new ExtensionsManager({
    extensions: (builder) =>
        builder.use(BaseSchemaSpecs, {}).use(Bold, {}).use(Table).use(YfmTable, {controls: false}),
}).buildDeps();

describe('table matrix format conversion', () => {
    it('should read foreign HTML styles and header cells without knowing their attributes', () => {
        const foreign = new Schema({
            nodes: schema.spec.nodes.append({
                foreign_table: {
                    group: 'block',
                    content: 'foreign_row+',
                    toDOM: () => ['table', 0],
                    ...createTableAdapter({
                        table: 'foreign_table',
                        row: 'foreign_row',
                        cell: 'foreign_cell',
                    }),
                },
                foreign_row: {
                    content: 'foreign_cell+',
                    toDOM: () => ['tr', 0],
                },
                foreign_cell: {
                    content: 'inline*',
                    attrs: {alignment: {default: 'center'}, shade: {default: 'red'}},
                    toDOM: ({attrs}) => [
                        'th',
                        {
                            style: `text-align:${attrs.alignment};vertical-align:baseline;background-color:${attrs.shade}`,
                        },
                        0,
                    ],
                },
            }),
            marks: schema.spec.marks,
        });
        const table = foreign.node('foreign_table', null, [
            foreign.node('foreign_row', null, [
                foreign.node('foreign_cell', null, foreign.text('A')),
            ]),
        ]);
        const geometry = getTableGeometry(table);
        assert(geometry);
        const source = extractTableMatrix(geometry, {
            top: 0,
            left: 0,
            bottom: 1,
            right: 1,
        });
        assert(source);

        const markdown = createMatrixTable(foreign, markdownTableMatrix, source);
        const yfm = createMatrixTable(foreign, yfmTableMatrix, source);

        expect(markdown?.table.firstChild?.textContent).toBe('A');
        expect(markdown?.table.firstChild?.firstChild?.firstChild?.attrs['cell-align']).toBe(
            'center',
        );
        expect(yfm?.table.attrs['data-header-rows']).toBe(1);
        expect(yfm?.table.firstChild?.firstChild?.firstChild?.attrs).toMatchObject({
            'data-halign': 'center',
            'data-valign': null,
            'data-bg': 'red',
        });

        const target = markupParser.parse('#|\n||::{valign="bottom"} Target ||\n|#').child(0);
        const pasted = createMatrixCell(foreign, yfmTableMatrix, {
            source: source.cells[0],
            contributions: source.cells,
            origin: source,
            rect: source.cells[0].rect,
            target: {table: target, cell: target.child(0).child(0).child(0)},
        });
        expect(pasted?.attrs).toMatchObject({'data-halign': 'center', 'data-valign': 'bottom'});
    });

    it('should refuse a table when the schema has no table cell type', () => {
        const {schema: withoutTables} = new ExtensionsManager({
            extensions: (builder) => builder.use(BaseSchemaSpecs, {}),
        }).buildDeps();
        const cell = contribution(Fragment.from(withoutTables.node('paragraph')));

        expect(
            createMatrixTable(withoutTables, markdownTableMatrix, sourceFromCells([cell])),
        ).toBeNull();
    });

    it('should refuse an empty contribution before joining content in a required inline cell', () => {
        const {schema: custom} = new ExtensionsManager({
            extensions: (builder) => {
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(BreaksSpecs, {preferredBreak: 'hard'})
                    .use(Table);
                builder.overrideNodeSpec('td', (spec) => ({...spec, content: 'inline+'}));
            },
        }).buildDeps();
        const empty = {
            rect: {top: 0, left: 0, bottom: 1, right: 1},
            node: custom.nodes.td.create(),
        };
        const text = {...empty, node: custom.nodes.td.create(null, custom.text('A'))};

        expect(
            createMatrixCell(custom, markdownTableMatrix, {
                contributions: [empty, text],
                source: empty,
                origin: sourceFromCells([empty, text]),
                rect: empty.rect,
            }),
        ).toBeNull();
    });

    it.each([0, 1])(
        'should use the first source row alignment for each new Markdown column with %s header rows',
        (headerRows) => {
            const cells = [
                {text: 'A', align: 'right'},
                {text: 'B', align: 'center'},
                {text: 'C', align: 'left'},
                {text: 'D', align: 'right'},
            ].map(({text, align}, index) => ({
                ...contribution(markupParser.parse(`**${text}**`).content, {
                    'data-cell-align': `cell-align-top-${align}`,
                }),
                rect: {
                    top: Math.floor(index / 2),
                    left: index % 2,
                    bottom: Math.floor(index / 2) + 1,
                    right: (index % 2) + 1,
                },
            }));
            const sourceJSON = JSON.stringify(cells);
            const result = createMatrixTable(
                schema,
                markdownTableMatrix,
                sourceFromCells(cells, 2, 2, headerRows),
            );

            expect(result).not.toBeNull();
            const geometry = getTableGeometry(result!.table)!;
            const sourceTop = headerRows ? 0 : 1;
            expect(result!.rect).toEqual({
                top: sourceTop,
                left: 0,
                bottom: sourceTop + 2,
                right: 2,
            });
            for (let row = 0; row < geometry.height; row++) {
                expect(geometry.cellAt(row, 0)!.node.attrs['cell-align']).toBe('right');
                expect(geometry.cellAt(row, 1)!.node.attrs['cell-align']).toBe('center');
            }
            expect(
                geometry.cellsInRect(result!.rect).map(({node}) => node.content.toJSON()),
            ).toEqual(cells.map(({node}) => node.firstChild!.content.toJSON()));
            expect(JSON.stringify(cells)).toBe(sourceJSON);
            result!.table.check();
        },
    );

    it('should join paragraphs with spaces, preserve marks and keep destination alignment', () => {
        const first = contribution(markupParser.parse('**A**').content, {
            'data-cell-align': 'cell-align-bottom-right',
        });
        const second = contribution(markupParser.parse('B').content);
        const result = createMatrixCell(schema, markdownTableMatrix, {
            contributions: [first, second],
            source: first,
            origin: sourceFromCells([first, second]),
            rect: {top: 1, left: 0, bottom: 2, right: 1},
            target: {
                table: markupParser.parse('| H |\n| --- |\n| target |').child(0),
                cell: schema.node('td', {'cell-align': 'left'}),
            },
        })!;

        expect(result.textContent).toBe('A B');
        expect(result.firstChild!.marks.map((mark) => mark.type.name)).toEqual([boldMarkName]);
        expect(result.attrs['cell-align']).toBe('left');
    });

    it.each(['blocks', 'span'])(
        'should refuse unsupported %s without flattening content',
        (feature) => {
            const source = contribution(markupParser.parse('A').content);
            if (feature === 'blocks')
                source.node = source.node.copy(source.node.content.append(source.node.content));
            if (feature === 'span') source.rect = {...source.rect, right: 2};

            expect(
                createMatrixCell(schema, markdownTableMatrix, {
                    contributions: [source],
                    source,
                    origin: sourceFromCells([source]),
                    rect: source.rect,
                }),
            ).toBeNull();
        },
    );

    it.each(['attributes', 'marks'] as const)(
        'should keep paragraph %s from being lost during inline conversion',
        (metadata) => {
            const custom = new Schema({
                nodes: schema.spec.nodes.update('paragraph', {
                    ...schema.nodes.paragraph.spec,
                    attrs: {...schema.nodes.paragraph.spec.attrs, payload: {default: null}},
                }),
                marks: schema.spec.marks,
            });
            const paragraph = custom.nodes.paragraph.create(
                metadata === 'attributes' ? {payload: 'keep'} : null,
                custom.text('A'),
                metadata === 'marks' ? [custom.marks[boldMarkName].create()] : undefined,
            );
            const cell = custom.nodes.yfm_td.create(null, paragraph);
            const table = custom.nodes.yfm_table.create(
                null,
                custom.nodes.yfm_tbody.create(null, custom.nodes.yfm_tr.create(null, cell)),
            );
            const source = {node: cell, rect: {top: 0, left: 0, bottom: 1, right: 1}};

            expect(
                createMatrixCell(custom, markdownTableMatrix, {
                    contributions: [source],
                    source,
                    rect: source.rect,
                    origin: {table, rows: [0]},
                }),
            ).toBeNull();
        },
    );

    it('should drop unsupported foreign formatting while preserving text and horizontal alignment', () => {
        const source = contribution(markupParser.parse('A').content, {
            'data-bg': 'red',
            'data-cell-align': 'cell-align-bottom-right',
        });

        const result = createMatrixCell(schema, markdownTableMatrix, {
            contributions: [source],
            source,
            origin: sourceFromCells([source]),
            rect: source.rect,
        });

        expect(result?.textContent).toBe('A');
        expect(result?.attrs).toEqual({'cell-align': 'right'});
    });

    it.each([NaN, 0.5])('should reject an invalid header count (%s)', (headerRows) => {
        expect(
            createMatrixTable(
                schema,
                markdownTableMatrix,
                sourceFromCells([contribution(Fragment.empty)], 1, 1, headerRows),
            ),
        ).toBeNull();
    });
    it.each([null, 'unknown'])(
        'should normalize Markdown alignment=%s before converting a pasted slice to YFM',
        (align) => {
            const cell = schema.nodes.td.create({'cell-align': align}, schema.text('A'));
            const body = schema.node('tbody', null, schema.node('tr', null, cell));
            const source = readValidMatrixSlice(new Slice(Fragment.from(body), 0, 0));

            const result = createMatrixTable(schema, yfmTableMatrix, source);

            expect(result?.table.firstChild?.firstChild?.firstChild?.attrs).toMatchObject({
                'data-halign': 'start',
                'data-valign': null,
            });
        },
    );
});

function contribution(content: Fragment, attrs?: Attrs): TableMatrixCell {
    return {
        rect: {top: 0, left: 0, bottom: 1, right: 1},
        node: schema.nodes.yfm_td.create(attrs, content),
    };
}

function sourceFromCells(
    cells: TableMatrixCell[],
    width = 1,
    height = 1,
    headerRows = 0,
): TableMatrixSource {
    const rows = Array.from({length: height}, (_, top) =>
        schema.nodes.yfm_tr.create(
            null,
            cells.filter((cell) => cell.rect.top === top).map((cell) => cell.node),
        ),
    );
    const table = schema.nodes.yfm_table.create(
        {'data-header-rows': headerRows},
        schema.nodes.yfm_tbody.create(null, rows),
    );
    return {table, rows: rows.map((_, index) => index), width, height, cells};
}
