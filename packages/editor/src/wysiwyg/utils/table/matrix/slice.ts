import {Fragment, type Node, type NodeType, Slice} from 'prosemirror-model';

import {getTableGeometry} from '../cell-selection/geometry';

import {createMatrixTable} from './create';
import {extractTableMatrix} from './source';
import type {TableMatrixSource} from './types';

type ReadMatrix = {source: TableMatrixSource; type: NodeType};

// Partial slices omit the table node, but still need its metadata after transforms.
const tableOrigins = new WeakMap<Slice, Node>();

export function readMatrixSlice(slice: Slice): ReadMatrix | 'invalid' | null {
    const first = slice.content.firstChild;
    if (!first) return null;
    const adapter = first.type.spec.tableMatrix;
    if (!adapter && !first.type.spec.tableGeometry) {
        return readMatrixFragment(slice, Object.values(first.type.schema.nodes));
    }
    if (!adapter || slice.content.childCount !== 1 || slice.openStart || slice.openEnd) return null;
    if (!first.type.spec.tableGeometry) return 'invalid';
    const clipboard = adapter.clipboard;
    if (clipboard?.readSlice) {
        const source = clipboard.readSlice(slice);
        return source && source !== 'invalid' ? {source, type: first.type} : source;
    }
    const geometry = getTableGeometry(first);
    if (!geometry) return 'invalid';
    const source = extractTableMatrix(geometry, {
        top: 0,
        left: 0,
        bottom: geometry.height,
        right: geometry.width,
    });
    return source ? {source, type: first.type} : 'invalid';
}

export function matrixSourceSlice(type: NodeType, source: TableMatrixSource): Slice | null {
    const adapter = type.spec.tableMatrix;
    if (!adapter) return null;
    const clipboard = adapter.clipboard;
    if (clipboard?.sourceSlice) {
        const slice = clipboard.sourceSlice(type.schema, source);
        if (slice?.content.size) tableOrigins.set(slice, source.table);
        return slice;
    }
    const snapshot = createMatrixTable(type.schema, adapter, source);
    return snapshot ? new Slice(Fragment.from(snapshot.table), 0, 0) : null;
}

export function getMatrixSliceOrigin(slice: Slice): Node | undefined {
    const first = slice.content.firstChild;
    if (slice.content.childCount === 1 && first?.type.spec.tableMatrix) return first;
    return tableOrigins.get(slice);
}

export function inheritMatrixSliceOrigin(source: Slice, result: Slice): Slice {
    const table = getMatrixSliceOrigin(source);
    if (result.content.size && table) tableOrigins.set(result, table);
    else tableOrigins.delete(result);
    return result;
}

function readMatrixFragment(slice: Slice, types: NodeType[]): ReadMatrix | 'invalid' | null {
    for (const type of types) {
        const reader = type.spec.tableMatrix?.clipboard;
        if (!type.spec.tableGeometry || !type.spec.tableMatrix || !reader?.readSlice) continue;
        const source = reader.readSlice(slice);
        if (source === 'invalid') return source;
        if (source) return {source, type};
    }
    return null;
}
