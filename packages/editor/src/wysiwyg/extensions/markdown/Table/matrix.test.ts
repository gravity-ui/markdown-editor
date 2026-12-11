import {Schema} from 'prosemirror-model';
import {describe, expect, it} from 'vitest';

import {ExtensionsManager} from '#core';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {getTableGeometry} from 'src/wysiwyg/utils/table/cell-selection/geometry';
import {createMatrixTable} from 'src/wysiwyg/utils/table/matrix/create';
import {createBuildOrigin} from 'src/wysiwyg/utils/table/matrix/html';
import {extractTableMatrix} from 'src/wysiwyg/utils/table/matrix/source';

import {markdownTableMatrix} from './matrix';

import {Table} from './index';

const {schema, markupParser} = new ExtensionsManager({
    extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(Table),
}).buildDeps();

describe('Markdown table matrix adapter', () => {
    it.each(['create', 'update'] as const)(
        'should %s a table directly without registered geometry',
        (operation) => {
            const custom = new Schema({
                nodes: schema.spec.nodes.update('table', {
                    ...schema.nodes.table.spec,
                    tableGeometry: undefined,
                }),
                marks: schema.spec.marks,
            });
            const table = custom.nodeFromJSON(
                markupParser.parse('| H |\n| --- |\n| A |').child(0).toJSON(),
            );

            const result = markdownTableMatrix.buildTable(custom, {
                operation,
                rows: [[table.child(0).child(0).child(0)], [table.child(1).child(0).child(0)]],
                origin: createBuildOrigin({table, rows: [0, 1]}),
            });

            expect(result?.table.toJSON()).toEqual(table.toJSON());
            expect(result?.rect).toEqual({top: 0, left: 0, bottom: 2, right: 1});
        },
    );

    it('should keep a header-only area separate from its empty body', () => {
        const table = markupParser.parse('| H |\n| ---: |\n| private |').firstChild!;
        const source = extractTableMatrix(getTableGeometry(table)!, {
            top: 0,
            left: 0,
            bottom: 1,
            right: 1,
        })!;

        const snapshot = createMatrixTable(schema, markdownTableMatrix, source)!;

        expect(snapshot.rect).toEqual({top: 0, left: 0, bottom: 1, right: 1});
        expect(snapshot.table.textContent).toBe('H');
        expect(snapshot.table.lastChild!.firstChild!.childCount).toBe(1);
        snapshot.table.check();
    });
    it('should reuse body cells when promoting a preceding row to the header', () => {
        const table = markupParser.parse('| H |\n| --- |\n| A |\n| B |').firstChild!;
        const body = table.lastChild!;
        const retainedCell = body.lastChild!.firstChild!;

        const {table: result} = markdownTableMatrix.buildTable(schema, {
            operation: 'update',
            rows: [[body.firstChild!.firstChild!], [retainedCell]],
            origin: createBuildOrigin({table, rows: [1, 2]}),
        })!;

        expect(result.lastChild!.firstChild!.firstChild!).toBe(retainedCell);
    });
    it('should copy only body data and exclude the required header from the logical rectangle', () => {
        const table = markupParser.parse(
            '| private | hidden |\n| --- | ---: |\n| A | B |',
        ).firstChild!;
        const source = extractTableMatrix(getTableGeometry(table)!, {
            top: 1,
            left: 0,
            bottom: 2,
            right: 2,
        })!;

        const snapshot = createMatrixTable(schema, markdownTableMatrix, source)!;

        expect(source.cells.map((cell) => cell.node.textContent)).toEqual(['A', 'B']);
        expect(snapshot.rect).toEqual({top: 1, left: 0, bottom: 2, right: 2});
        expect(snapshot.table.firstChild!.textContent).toBe('');
        expect(snapshot.table.lastChild!.textContent).toBe('AB');
        expect(snapshot.table.lastChild!.firstChild!.lastChild!.attrs['cell-align']).toBe('right');
        snapshot.table.check();
    });
});
