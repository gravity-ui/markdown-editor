import type {Attrs, Mark, Node, NodeType, Schema, Slice} from 'prosemirror-model';

import type {CellRect} from '../cell-selection/geometry';

export type TableMatrixCell = {rect: CellRect; node: Node};

export type TableMatrixOrigin = {
    table: Node;
    // Original row index for each logical row, including rows covered by spans.
    rows: readonly number[];
};

export type TableBuildOrigin = TableMatrixOrigin & {
    // Created on first access. Treat the HTML shells as read-only.
    readonly html: HTMLTableElement;
};

export type TableBuildInput = {
    operation: 'create' | 'update';
    rows: readonly (readonly Node[])[];
    // For updates, rows map retained rows of the existing table; appended rows have no entry.
    origin: TableBuildOrigin;
};

// A complete node subtree, relative to the table position.
export type TableRange = {from: number; to: number};

export type TableStructure = {
    // One removable range per logical row, relative to the table position.
    rows: readonly TableRange[];
    // Override cell deletion ranges for wrappers. Keys are geometry cell offsets.
    cellRanges?: ReadonlyMap<number, TableRange>;
};

export type TableMatrixSource = Readonly<
    TableMatrixOrigin & {
        width: number;
        height: number;
        cells: readonly TableMatrixCell[];
    }
>;

export type TableMatrixSnapshot = {table: Node; rect: CellRect};

export type TableMatrixCellInput = {
    source: TableMatrixCell;
    rect: CellRect;
    origin: TableMatrixOrigin;
    target?: {table: Node; cell: Node};
    // Source cell shell without content. Created on first access; do not mutate.
    readonly html: HTMLTableCellElement;
};

export type TableMatrixCellSpec = {
    type: NodeType;
    attrs?: Attrs | null;
    marks?: readonly Mark[];
};

// Null means an unrecognized format. 'invalid' rejects a recognized matrix.
export type MatrixSliceResult = TableMatrixSource | 'invalid' | null;

export interface TableClipboard {
    readSlice?(slice: Slice): MatrixSliceResult;
    sourceSlice?(schema: Schema, source: TableMatrixSource): Slice | null;
    // Returns a fresh td/th element without cell content.
    // The common serializer writes spans and content. Defaults to the cell's toDOM.
    cellToHTML?(source: TableMatrixSource, cell: TableMatrixCell): HTMLTableCellElement;
    writeHtml?(table: HTMLTableElement, source: TableMatrixSource): void;
}

export interface TableMatrixAdapter {
    // Reads the structure and checks table metadata.
    read(table: Node): TableStructure | null;
    cell(schema: Schema, input: TableMatrixCellInput): TableMatrixCellSpec | null;
    buildTable(schema: Schema, input: TableBuildInput): TableMatrixSnapshot | null;
    readonly clipboard?: TableClipboard;
}

declare module 'prosemirror-model' {
    interface NodeSpec {
        tableMatrix?: TableMatrixAdapter;
    }
}
