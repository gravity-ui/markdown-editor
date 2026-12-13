import {Schema} from 'prosemirror-model';
import {assert, describe, expect, it} from 'vitest';

import {getTableGeometry} from '../cell-selection/geometry';

import {createTableAdapter} from './adapter';
import {createMatrixTable} from './create';
import {createBuildOrigin, createCellInput} from './html';
import {extractTableMatrix} from './source';

describe('matrix HTML shells', () => {
    it('should export cell attributes without serializing content', () => {
        const {source} = sourceTable();
        const input = createCellInput({
            source: source.cells[0],
            rect: source.cells[0].rect,
            origin: source,
        });

        const html = input.html;
        expect(html.tagName).toBe('TD');
        expect(input.html.style.textAlign).toBe('right');
        expect(input.html.childNodes.length).toBe(0);
        expect(input.html).toBe(html);
        const origin = createBuildOrigin(source);
        expect(origin.html.rows.length).toBe(2);
        expect(origin.html.textContent).toBe('');
    });

    it('should avoid HTML creation when rebuilding the same format', () => {
        const {schema, source} = sourceTable();
        schema.nodes.cell.spec.toDOM = () => {
            throw new Error('Native copies must not need DOM');
        };

        const adapter = source.table.type.spec.tableMatrix;
        assert(adapter);
        const result = createMatrixTable(schema, adapter, source);

        expect(result?.table.eq(source.table)).toBe(true);
    });

    it.each([false, true])(
        'should use matrix spans in cell and table HTML: custom=%s',
        (custom) => {
            const {schema, source} = sourceTable();
            schema.nodes.cell.spec.toDOM = () => ['td', {rowspan: 9, colspan: 9}, 0];
            if (custom) {
                const adapter = schema.nodes.table.spec.tableMatrix;
                assert(adapter);
                schema.nodes.table.spec.tableMatrix = {
                    ...adapter,
                    clipboard: {
                        cellToHTML: () => {
                            const element = document.createElement('td');
                            element.rowSpan = element.colSpan = 9;
                            return element;
                        },
                    },
                };
            }
            const merged = {
                ...source,
                width: 2,
                cells: [{...source.cells[0], rect: {top: 0, left: 0, bottom: 2, right: 2}}],
            };
            for (const [matrix, expected] of [
                [source, '<td></td>'],
                [merged, '<td rowspan="2" colspan="2"></td>'],
            ] as const) {
                const cell = matrix.cells[0];
                const input = createCellInput({source: cell, rect: cell.rect, origin: matrix});

                expect(input.html.outerHTML).toBe(expected);
                expect(createBuildOrigin(matrix).html.rows[0].cells[0].outerHTML).toBe(expected);
            }
        },
    );
});

function sourceTable() {
    const schema = new Schema({
        nodes: {
            doc: {content: 'table'},
            table: {
                content: 'row+',
                ...createTableAdapter({table: 'table', row: 'row', cell: 'cell'}),
            },
            row: {content: 'cell+'},
            cell: {
                content: '(text | inline)*',
                toDOM: () => ['td', {style: 'text-align: right'}, 0],
            },
            inline: {
                inline: true,
                toDOM: () => {
                    throw new Error('Cell content must stay as nodes');
                },
            },
            text: {},
        },
    });
    const table = schema.nodes.table.create(null, [
        schema.nodes.row.create(null, schema.nodes.cell.create(null, schema.nodes.inline.create())),
        schema.nodes.row.create(null, schema.nodes.cell.create(null, schema.text('second'))),
    ]);
    const geometry = getTableGeometry(table);
    assert(geometry);
    const source = extractTableMatrix(geometry, {top: 0, left: 0, bottom: 2, right: 1});
    assert(source);
    return {schema, source};
}
