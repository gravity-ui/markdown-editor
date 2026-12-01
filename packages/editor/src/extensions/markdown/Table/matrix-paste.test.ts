import {Fragment, Slice} from 'prosemirror-model';
import {describe, expect, it} from 'vitest';

import {ExtensionsManager} from '#core';
import {BaseSchemaSpecs} from 'src/extensions/base/specs';
import {YfmTable} from 'src/extensions/yfm/YfmTable';
import {yfmTableMatrix} from 'src/extensions/yfm/YfmTable/matrix';
import {getTableGeometry} from 'src/table-utils/cell-selection/geometry';
import {createMatrixTable} from 'src/table-utils/matrix/create';
import {matrixSourceSlice, readMatrixSlice} from 'src/table-utils/matrix/slice';
import {extractTableMatrix} from 'src/table-utils/matrix/source';

import {readValidMatrixSlice} from '../../../../tests/utils';

import {Table} from './index';

const {schema, markupParser} = new ExtensionsManager({
    extensions: (builder) =>
        builder.use(BaseSchemaSpecs, {}).use(Table).use(YfmTable, {controls: false}),
}).buildDeps();

describe('Markdown matrix paste slices', () => {
    it.each([null, 'unknown'])(
        'should normalize Markdown alignment=%s before converting a pasted slice to YFM',
        (align) => {
            const cell = schema.nodes.td.create({'cell-align': align}, schema.text('A'));
            const body = schema.node('tbody', null, schema.node('tr', null, cell));
            const source = readValidMatrixSlice(new Slice(Fragment.from(body), 0, 0));

            const result = createMatrixTable(schema, yfmTableMatrix, source);

            expect(result?.table.firstChild?.firstChild?.firstChild?.attrs['data-cell-align']).toBe(
                'cell-align-top-left',
            );
        },
    );

    it.each([0, 1])('should retain the logical row without service rows at %s', (top) => {
        const table = markupParser.parse('| H |\n| ---: |\n| A |').firstChild!;
        const source = extractTableMatrix(getTableGeometry(table)!, {
            top,
            left: 0,
            bottom: top + 1,
            right: 1,
        })!;

        const slice = matrixSourceSlice(table.type, source)!;
        const result = readMatrixSlice(slice)!;

        expect(slice.content.firstChild!.type.name).toBe('tbody');
        expect(slice.content.firstChild!.childCount).toBe(1);
        expect(result).toMatchObject({
            type: table.type,
            source: {cells: source.cells, width: source.width, height: source.height},
        });
    });

    it('should read an open section and pad rows after slice transforms', () => {
        const row = (...text: string[]) =>
            schema.node(
                'tr',
                null,
                text.map((value) => schema.node('td', null, schema.text(value))),
            );
        const slice = new Slice(
            Fragment.from(schema.node('tbody', null, [row('A', 'B'), row('C')])),
            1,
            1,
        );

        const source = readValidMatrixSlice(slice)!;

        expect([source.width, source.height, source.rows[0]]).toEqual([2, 2, 1]);
        expect(source.cells.map((cell) => cell.node.textContent)).toEqual(['A', 'B', 'C', '']);
    });

    it('should leave transformed non-table content on the ordinary route', () => {
        expect(readMatrixSlice(Slice.empty)).toBeNull();
        expect(
            readMatrixSlice(
                new Slice(
                    Fragment.from(schema.node('paragraph', null, schema.text('changed'))),
                    0,
                    0,
                ),
            ),
        ).toBeNull();
    });

    it('should reject a recognized table with non-table content', () => {
        const table = schema.nodes.table.create(
            null,
            schema.node('paragraph', null, schema.text('invalid')),
        );

        expect(readMatrixSlice(new Slice(Fragment.from(table), 0, 0))).toBe('invalid');
    });

    it('should keep multiple tables and open full-table slices on the ordinary route', () => {
        const table = markupParser.parse('| H |\n| --- |\n| A |').firstChild!;
        expect(readMatrixSlice(new Slice(Fragment.fromArray([table, table]), 0, 0))).toBeNull();
        expect(
            readMatrixSlice(new Slice(Fragment.fromArray([table, table.lastChild!]), 0, 0)),
        ).toBeNull();
        expect(readMatrixSlice(new Slice(Fragment.from(table), 1, 1))).toBeNull();
    });
});
