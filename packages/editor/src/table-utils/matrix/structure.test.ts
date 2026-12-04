import {Schema} from 'prosemirror-model';
import {describe, expect, it} from 'vitest';

import {getTableGeometry} from '../cell-selection/geometry';

import {createTableAdapter} from './adapter';
import {createTableRows, createTableSnapshot, readTableStructure} from './structure';

const schema = new Schema({
    nodes: {
        doc: {content: 'table'},
        table: {
            content: 'caption? row+',
            ...createTableAdapter({table: 'table', row: 'row', cell: 'cell'}),
        },
        caption: {content: 'table'},
        row: {content: 'cell+'},
        cell: {content: 'table*'},
        text: {},
    },
});

describe('table structure helpers', () => {
    it('should exclude nested table rows and keep repeated row occurrences', () => {
        const row = schema.node('row', null, schema.node('cell'));
        const nested = schema.node('table', null, row);
        const table = schema.node('table', null, [
            schema.node('caption', null, nested),
            schema.node('row', null, schema.node('cell', null, nested)),
            row,
            row,
        ]);

        expect(readTableStructure(table, schema.nodes.row)).toEqual({
            rows: [
                {from: 9, to: 19},
                {from: 19, to: 23},
                {from: 23, to: 27},
            ],
        });
    });

    it('should build rows without copying cells and reject incompatible content', () => {
        const cell = schema.node('cell');
        const rows = createTableRows(schema.nodes.row, [[cell]]);

        expect(rows?.[0].firstChild).toBe(cell);
        expect(createTableRows(schema.nodes.row, [[schema.text('A')]])).toBeNull();
    });

    it('should rebuild a row with required metadata from its original node', () => {
        const custom = new Schema({
            nodes: {
                doc: {content: 'row*'},
                row: {content: 'cell+', attrs: {payload: {}}},
                cell: {},
                text: {},
            },
        });
        const cell = custom.node('cell');
        const original = custom.node('row', {payload: {id: 'keep'}}, [cell, cell]);

        const rows = createTableRows(custom.nodes.row, [[cell]], [original]);

        expect(rows?.[0].attrs.payload).toEqual({id: 'keep'});
        expect(rows?.[0].childCount).toBe(1);
        expect(rows?.[0].child(0)).toBe(cell);
    });

    it('should use the full table or an explicit rectangle and reject invalid geometry', () => {
        const row = schema.node('row', null, schema.node('cell'));
        const table = schema.node('table', null, [row, row]);
        const geometry = getTableGeometry(table);
        const rect = {top: 1, left: 0, bottom: 2, right: 1};

        expect(createTableSnapshot(geometry)).toEqual({
            table,
            rect: {top: 0, left: 0, bottom: 2, right: 1},
        });
        expect(createTableSnapshot(geometry, rect)).toEqual({table, rect});
        expect(createTableSnapshot(null)).toBeNull();
    });
});
