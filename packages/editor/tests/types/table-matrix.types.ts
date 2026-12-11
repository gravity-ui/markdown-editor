import type {Node, NodeSpec, Schema} from 'prosemirror-model';

import {type TableAdapterOptions, createTableAdapter} from '../../src/wysiwyg/utils';
import type {TableGeometryFactory} from '../../src/wysiwyg/utils/table/cell-selection/geometry';
import {createMatrixTable} from '../../src/wysiwyg/utils/table/matrix/create';
import type {
    TableBuildOrigin,
    TableMatrixAdapter,
    TableMatrixCellInput,
    TableMatrixSnapshot,
    TableMatrixSource,
    TableStructure,
} from '../../src/wysiwyg/utils/table/matrix/types';

export function shouldUseExplicitMatrixOperations(
    adapter: TableMatrixAdapter,
    schema: Schema,
    origin: TableBuildOrigin,
    input: TableMatrixCellInput,
) {
    const structure: TableStructure | null = adapter.read(origin.table);
    // @ts-expect-error Reading structure does not take source cells.
    adapter.read(origin.table, [input.source.node]);
    const rows = [[input.source.node]];
    const snapshot: TableMatrixSnapshot | null = adapter.buildTable(schema, {
        operation: 'update',
        rows,
        origin,
    });
    const targetInput: TableMatrixCellInput = {
        ...input,
        target: {table: origin.table, cell: input.source.node},
    };
    // @ts-expect-error The operation must be explicit.
    adapter.buildTable(schema, {rows, origin});
    // @ts-expect-error A target needs both its cell and table.
    targetInput.target = {cell: input.source.node};
    // @ts-expect-error Geometry limits are not a clipboard callback.
    const removed: unknown = adapter.clipboard?.canReadClipboardTable;
    return {structure, snapshot, targetInput, removed};
}

export function shouldAllowIndependentTableCapabilities(
    geometry: TableGeometryFactory,
    matrix: TableMatrixAdapter,
) {
    const geometryOnly: NodeSpec = {tableGeometry: geometry};
    const matrixOnly: NodeSpec = {tableMatrix: matrix};
    const both: NodeSpec = {tableGeometry: geometry, tableMatrix: matrix};
    const neither: NodeSpec = {};
    const optionalGeometry: TableGeometryFactory | undefined = neither.tableGeometry;
    const optionalMatrix: TableMatrixAdapter | undefined = neither.tableMatrix;
    return {geometryOnly, matrixOnly, both, neither, optionalGeometry, optionalMatrix};
}

export function shouldUsePureMatrixAdapterResults(
    adapter: TableMatrixAdapter,
    schema: Schema,
    source: TableMatrixSource,
) {
    const snapshot: TableMatrixSnapshot | null = createMatrixTable(schema, adapter, source);
    const table: Node = source.table;
    // @ts-expect-error A schema is required to create table nodes.
    createMatrixTable(adapter, source);
    // @ts-expect-error Matrix sources keep raw nodes, not portable cell attributes.
    const attrs: unknown = source.cells[0].attrs;
    // @ts-expect-error A geometry factory is not a matrix adapter.
    const invalid: NodeSpec = {tableMatrix: () => null};
    return {snapshot, table, attrs, invalid};
}

export function shouldConfigureATableWithoutCallbacks() {
    const options: TableAdapterOptions = {
        table: 'customTable',
        row: 'customRow',
        cell: 'customCell',
    };
    const spec: NodeSpec = {content: 'customRow+', ...createTableAdapter(options)};
    // @ts-expect-error The cell node name is required.
    createTableAdapter({table: 'customTable', row: 'customRow'});
    return spec;
}

export function shouldConfigureATableWithABody() {
    const options: TableAdapterOptions = {
        table: 'customTable',
        body: 'customBody',
        row: 'customRow',
        cell: 'customCell',
    };
    const spec: NodeSpec = {content: 'customBody', ...createTableAdapter(options)};
    return spec;
}

export function shouldRejectFormatSpecificHelperOptions() {
    const names = {table: 'table', row: 'row', cell: 'cell'};
    // @ts-expect-error The helper does not configure custom geometry.
    createTableAdapter({...names, geometry: () => null});
    // @ts-expect-error The helper does not expose a cell attribute codec.
    createTableAdapter({...names, createCellAttrs: () => ({})});
    // @ts-expect-error Tables with different header cell types need their own implementation.
    createTableAdapter({...names, headerCell: 'head'});
}

export function shouldKeepFormatDetailsOutOfTheMatrix(
    source: TableMatrixSource,
    input: TableMatrixCellInput,
) {
    // @ts-expect-error Row roles belong to the table implementation.
    const headerRows: unknown = source.headerRows;
    // @ts-expect-error The table implementation chooses the cell type.
    const header: unknown = input.header;
    const spec = createTableAdapter({table: 'table', row: 'row', cell: 'cell'});
    // @ts-expect-error Matrix clipboard hooks have no separate schema registration.
    const clipboard: unknown = spec.tableClipboard;
    return {headerRows, header, clipboard};
}
