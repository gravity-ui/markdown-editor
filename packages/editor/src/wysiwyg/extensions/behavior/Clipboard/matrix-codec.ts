import {Fragment, type Schema, Slice} from 'prosemirror-model';
import type {EditorView} from 'prosemirror-view';

import type {Serializer} from '#core';
import type {Logger} from 'src/common/logger';
import {DataTransferType} from 'src/common/utils/clipboard';
import {getTableGeometry} from 'src/wysiwyg/utils/table/cell-selection/geometry';
import type {TableCellSelection} from 'src/wysiwyg/utils/table/cell-selection/selection';
import {createMatrixTable} from 'src/wysiwyg/utils/table/matrix/create';
import {serializeMatrixHtml} from 'src/wysiwyg/utils/table/matrix/html';
import {validateMatrixJSON} from 'src/wysiwyg/utils/table/matrix/json';
import {
    inheritMatrixSliceOrigin,
    matrixSourceSlice,
    readMatrixSlice,
} from 'src/wysiwyg/utils/table/matrix/slice';
import {extractTableMatrix} from 'src/wysiwyg/utils/table/matrix/source';
import type {TableMatrixSource} from 'src/wysiwyg/utils/table/matrix/types';

import type {SerializeResult} from './clipboard';
import type {ClipboardMetadataSection} from './metadata';

type TableMatrixPayload = {
    slice: Record<string, unknown>;
    rect: Record<string, unknown>;
};

export const tableMatrixSection: ClipboardMetadataSection<TableMatrixPayload> = {
    name: 'tableMatrix',
    version: 1,
    parse({slice, rect}) {
        return isRecord(slice) && isRecord(rect) ? {slice, rect} : undefined;
    },
};

export function readMatrixPayload(
    payload: TableMatrixPayload,
    schema: Schema,
    logger: Logger.ILogger,
    serializer: Serializer,
): Slice | null {
    try {
        const {slice, rect} = payload;
        if (
            (slice.openStart !== undefined && slice.openStart !== 0) ||
            (slice.openEnd !== undefined && slice.openEnd !== 0) ||
            !Array.isArray(slice.content) ||
            slice.content.length !== 1 ||
            !validateMatrixJSON(slice.content[0], schema)
        )
            throw new RangeError('Invalid slice');
        const {top, left, bottom, right} = rect;
        if (
            typeof top !== 'number' ||
            typeof left !== 'number' ||
            typeof bottom !== 'number' ||
            typeof right !== 'number'
        )
            throw new RangeError('Invalid rectangle');

        const table = Slice.fromJSON(schema, slice).content.firstChild!;
        table.check();
        table.descendants((node) => {
            if (node.type.spec.tableGeometry && !getTableGeometry(node))
                throw new RangeError('Invalid nested table');
        });
        const geometry = getTableGeometry(table);
        const source = geometry && extractTableMatrix(geometry, {top, left, bottom, right});
        const result = source && matrixSourceSlice(table.type, source);
        if (!result) throw new RangeError('Invalid matrix');
        // JSON skips parser checks. Reject content that would break Markdown export after paste.
        serializer.serialize(schema.topNodeType.create(null, table));
        return result;
    } catch {
        logger.warn('Cannot read table matrix clipboard data', {
            format: DataTransferType.Metadata,
            section: 'tableMatrix',
            reason: 'invalid-payload',
        });
        return null;
    }
}

export function serializeMatrixSelection(
    selection: TableCellSelection,
    view: EditorView,
    serializer: Serializer,
): SerializeResult | null {
    const {schema} = view.state;
    const matrix = getCopiedMatrix(selection, view);
    if (!matrix) return null;
    const {source, type} = matrix;
    const adapter = type.spec.tableMatrix;
    if (!adapter) return null;
    const snapshot = createMatrixTable(schema, adapter, source);
    if (!snapshot) return null;
    const slice = new Slice(Fragment.from(snapshot.table), 0, 0);
    return {
        metadata: [
            {section: tableMatrixSection, value: {slice: slice.toJSON(), rect: snapshot.rect}},
        ],
        html: serializeMatrixHtml(
            source,
            schema,
            adapter.clipboard,
            view.someProp('clipboardSerializer'),
        ),
        text:
            view.someProp('clipboardTextSerializer', (serialize) => {
                const logical = matrix.slice ?? matrixSourceSlice(type, source);
                return logical && serialize(logical, view);
            }) || serializeMatrixText(source),
        markup: serializer.serialize(schema.topNodeType.create(null, snapshot.table)),
    };
}

function getCopiedMatrix(selection: TableCellSelection, view: EditorView) {
    const source = extractTableMatrix(selection.geometry, selection.rect);
    const {type} = selection.geometry.table;
    if (!source) return null;
    if (!view.someProp('transformCopied')) return {source, type, slice: null};
    const original = matrixSourceSlice(type, source);
    if (!original) return null;
    let slice = original;
    view.someProp('transformCopied', (transform) => {
        slice = inheritMatrixSliceOrigin(slice, transform(slice, view));
    });
    const matrix = slice === original ? {source, type} : readMatrixSlice(slice);
    return matrix && matrix !== 'invalid' ? {...matrix, slice} : null;
}

function serializeMatrixText(source: TableMatrixSource): string {
    const rows: string[][] = Array.from({length: source.height}, () =>
        Array(source.width).fill(''),
    );
    for (const cell of source.cells) {
        const text = cell.node.content.textBetween(
            0,
            cell.node.content.size,
            '\n',
            (node) =>
                node.type.spec.leafText?.(node) ??
                (node.type.spec.isBreak ? '\n' : (node.attrs.alt ?? '')),
        );
        rows[cell.rect.top][cell.rect.left] = /[\t\n"]/.test(text)
            ? `"${text.replaceAll('"', '""')}"`
            : text;
    }
    return rows.map((row) => row.join('\t')).join('\n');
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
