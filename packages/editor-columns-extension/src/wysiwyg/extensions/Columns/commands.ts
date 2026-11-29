import {get$Cursor, pType} from '@gravity-ui/markdown-editor';
import type {ResolvedPos, Schema} from '@gravity-ui/markdown-editor/pm/model';
import {
    type Command,
    type EditorState,
    TextSelection,
    type Transaction,
} from '@gravity-ui/markdown-editor/pm/state';
import {
    type ColumnsItemStyle,
    type ColumnsSection,
    columnsEvenWidths,
    columnsMaxCount,
    columnsMinCount,
} from '@gravity-ui/markdown-plugin-columns';

import {columnsItemNodeType, columnsNodeType} from './ColumnsSpecs';

export type ColumnSide = 'before' | 'after';

function sectionAt(state: EditorState, pos: number) {
    const node = state.doc.nodeAt(pos);
    return node?.type === columnsNodeType(state.schema) ? node : null;
}

/** The column at `pos` with its section. */
function columnAt(state: EditorState, pos: number) {
    const node = state.doc.nodeAt(pos);
    if (node?.type !== columnsItemNodeType(state.schema)) return null;
    const $pos = state.doc.resolve(pos);
    return {node, section: $pos.parent, sectionPos: $pos.before(), index: $pos.index()};
}

const isInsideColumns = ($pos: ResolvedPos) => {
    const type = columnsNodeType($pos.doc.type.schema);
    for (let depth = $pos.depth; depth > 0; depth--) {
        if ($pos.node(depth).type === type) return true;
    }
    return false;
};

// The widths plugin splits the grid between new columns.
const createColumns = (schema: Schema, count: number) =>
    Array.from({length: count}, () => columnsItemNodeType(schema).createAndFill()!);

/** `+ 2` skips the opening tokens of the column and of its first textblock. */
const selectColumnStart = (tr: Transaction, columnPos: number) =>
    tr.setSelection(TextSelection.near(tr.doc.resolve(columnPos + 2)));

export const insertColumns =
    (count: number): Command =>
    (state, dispatch) => {
        if (count < columnsMinCount || count > columnsMaxCount) return false;
        const $cursor = get$Cursor(state.selection);
        if ($cursor?.parent.type !== pType(state.schema) || isInsideColumns($cursor)) return false;
        if (dispatch) {
            const type = columnsNodeType(state.schema);
            const tr = state.tr.replaceSelectionWith(
                type.create(null, createColumns(state.schema, count)),
            );
            let start = 0;
            tr.mapping.maps[tr.mapping.maps.length - 1].forEach((_from, _to, newFrom) => {
                start = newFrom;
            });
            // A split paragraph puts the replaced range inside its first half.
            const $start = tr.doc.resolve(start);
            const sectionPos = $start.nodeAfter?.type === type ? start : $start.after();
            dispatch(selectColumnStart(tr, sectionPos + 1).scrollIntoView());
        }
        return true;
    };

export const setColumnsCount =
    (pos: number, count: number): Command =>
    (state, dispatch) => {
        const section = sectionAt(state, pos);
        if (!section || count < columnsMinCount || count > columnsMaxCount) return false;
        if (dispatch && count !== section.childCount) {
            const tr = state.tr;
            const end = pos + section.nodeSize - 1;
            if (count > section.childCount) {
                tr.insert(end, createColumns(state.schema, count - section.childCount));
            } else {
                let from = end;
                for (let index = section.childCount - 1; index >= count; index--) {
                    from -= section.child(index).nodeSize;
                }
                tr.delete(from, end);
            }
            dispatch(tr.scrollIntoView());
        }
        return true;
    };

export const distributeColumns =
    (pos: number): Command =>
    (state, dispatch) => {
        const section = sectionAt(state, pos);
        if (!section) return false;
        return setColumnsWidths(pos, columnsEvenWidths(section.childCount))(state, dispatch);
    };

export const setColumnsWidths =
    (pos: number, widths: readonly number[]): Command =>
    (state, dispatch) => {
        const section = sectionAt(state, pos);
        if (!section || widths.length !== section.childCount) return false;
        if (dispatch) {
            const tr = state.tr;
            section.forEach((column, offset, index) => {
                if (column.attrs.width !== widths[index]) {
                    tr.setNodeAttribute(pos + 1 + offset, 'width', widths[index]);
                }
            });
            if (tr.docChanged) dispatch(tr);
        }
        return true;
    };

export const setColumnsBackground =
    (pos: number, color: ColumnsSection['bg-color']): Command =>
    (state, dispatch) => {
        const section = sectionAt(state, pos);
        if (!section) return false;
        if (dispatch && section.attrs['bg-color'] !== color) {
            dispatch(state.tr.setNodeAttribute(pos, 'bg-color', color));
        }
        return true;
    };

export const removeColumns =
    (pos: number): Command =>
    (state, dispatch) => {
        const section = sectionAt(state, pos);
        if (!section) return false;
        if (dispatch) dispatch(state.tr.delete(pos, pos + section.nodeSize).scrollIntoView());
        return true;
    };

export const insertColumn =
    (pos: number, side: ColumnSide): Command =>
    (state, dispatch) => {
        const column = columnAt(state, pos);
        if (!column || column.section.childCount >= columnsMaxCount) return false;
        if (dispatch) {
            const insertPos = side === 'before' ? pos : pos + column.node.nodeSize;
            const tr = state.tr.insert(insertPos, createColumns(state.schema, 1));
            dispatch(selectColumnStart(tr, insertPos).scrollIntoView());
        }
        return true;
    };

export const clearColumn =
    (pos: number): Command =>
    (state, dispatch) => {
        const column = columnAt(state, pos);
        if (!column) return false;
        if (dispatch) {
            const tr = state.tr.replaceWith(
                pos + 1,
                pos + column.node.nodeSize - 1,
                pType(state.schema).create(),
            );
            dispatch(selectColumnStart(tr, pos));
        }
        return true;
    };

export const removeColumn =
    (pos: number): Command =>
    (state, dispatch) => {
        const column = columnAt(state, pos);
        if (!column || column.section.childCount <= columnsMinCount) return false;
        if (dispatch) {
            const tr = state.tr.delete(pos, pos + column.node.nodeSize);
            let neighborPos = column.sectionPos + 1;
            for (let index = 0; index < column.index - 1; index++) {
                neighborPos += column.section.child(index).nodeSize;
            }
            dispatch(selectColumnStart(tr, neighborPos).scrollIntoView());
        }
        return true;
    };

export const setColumnStyle =
    (pos: number, style: Partial<ColumnsItemStyle>): Command =>
    (state, dispatch) => {
        const column = columnAt(state, pos);
        if (!column) return false;
        if (dispatch) {
            const tr = state.tr;
            for (const [name, value] of Object.entries(style)) {
                if (column.node.attrs[name] !== value) tr.setNodeAttribute(pos, name, value);
            }
            if (tr.docChanged) dispatch(tr);
        }
        return true;
    };
