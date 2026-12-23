import throttle from 'es-toolkit/compat/throttle';

import {type EditorState, Plugin, type Transaction} from '#pm/state';
import {findParentNode, findParentNodeClosestToPos, findSelectedNodeOfType} from '#pm/utils';
import {Decoration, DecorationSet, type EditorView} from '#pm/view';
import {isTableCellNode, isTableNode} from 'src/wysiwyg/utils/table';
import {isTableCellSelectionDragging} from 'src/wysiwyg/utils/table/cell-selection/plugin';
import {TableCellSelection} from 'src/wysiwyg/utils/table/cell-selection/selection';
import {TableDesc} from 'src/wysiwyg/utils/table/table-desc';

import {YfmTableNode, yfmTableType} from '../../../YfmTableSpecs';
import {
    YfmTableDecorationType as DecoType,
    YfmTableDecorationTypeKey as decoTypeKey,
} from '../const';
import {yfmTableCellView} from '../nodeviews/yfm-table-cell-view';
import {yfmTableView} from '../nodeviews/yfm-table-view';

import {type HoverState, type PluginState, focusPluginKey as pluginKey} from './focus-plugin-key';

const FOCUSED_CLASSNAME = 'yfm-table-focused';

type Meta = {newState: HoverState} | undefined;

function shouldUpdateState(prev: HoverState, curr: HoverState): boolean {
    if (prev === null && curr === null) return false;
    if (prev === null || curr === null) return true;
    if (
        prev.rowIdx === curr.rowIdx &&
        prev.columnIdx === curr.columnIdx &&
        prev.tablePos === curr.tablePos
    )
        return false;
    return true;
}

export const yfmTableFocusPlugin = (opts: {
    dndEnabled: boolean;
    headerRowsEnabled: boolean;
    cellSelectionEnabled: boolean;
}) => {
    return new Plugin<PluginState>({
        key: pluginKey,
        state: {
            init(_config, state) {
                return updateAfterChanges(
                    state,
                    undefined,
                    opts.cellSelectionEnabled ? false : undefined,
                );
            },
            apply: (tr, prev, oldState, state) => {
                // Cell selection state is updated first (VeryHigh priority).
                const dragging = opts.cellSelectionEnabled
                    ? isTableCellSelectionDragging(state)
                    : undefined;
                if (
                    tr.selectionSet ||
                    tr.docChanged ||
                    (dragging !== undefined && dragging !== isTableCellSelectionDragging(oldState))
                ) {
                    return updateAfterChanges(tr, prev, dragging);
                }

                const meta: Meta = tr.getMeta(pluginKey);
                if (meta) {
                    const plState = {...prev};
                    plState.decorations = plState.decorations.map(tr.mapping, tr.doc);
                    {
                        const decosToRemove = plState.decorations.find(
                            undefined,
                            undefined,
                            (spec) =>
                                spec[decoTypeKey] === DecoType.ShowRowControl ||
                                spec[decoTypeKey] === DecoType.ShowColumnControl,
                        );
                        plState.decorations = plState.decorations.remove(decosToRemove);
                    }
                    plState.hover = meta.newState;
                    if (plState.hover && plState.activeTablePos === plState.hover.tablePos) {
                        const table = tr.doc.nodeAt(plState.activeTablePos)!;
                        const tableDesc = TableDesc.create(table)!;
                        const rowCell = tableDesc.getRelativePosForCell(plState.hover.rowIdx, 0);
                        const columnCell = tableDesc.getRelativePosForCell(
                            0,
                            plState.hover.columnIdx,
                        );

                        if (rowCell.type === 'real') {
                            plState.decorations = plState.decorations.add(tr.doc, [
                                Decoration.node(
                                    plState.activeTablePos + rowCell.from,
                                    plState.activeTablePos + rowCell.to,
                                    {},
                                    {[decoTypeKey]: DecoType.ShowRowControl},
                                ),
                            ]);
                        }

                        if (columnCell.type === 'real') {
                            plState.decorations = plState.decorations.add(tr.doc, [
                                Decoration.node(
                                    plState.activeTablePos + columnCell.from,
                                    plState.activeTablePos + columnCell.to,
                                    {},
                                    {[decoTypeKey]: DecoType.ShowColumnControl},
                                ),
                            ]);
                        }
                    }
                    return plState;
                }

                return prev;
            },
        },
        props: {
            nodeViews: {
                [YfmTableNode.Table]: yfmTableView(opts),
                [YfmTableNode.Cell]: yfmTableCellView(opts),
            },
            decorations(state) {
                return pluginKey.getState(state)?.decorations;
            },
            handleDOMEvents: {
                mousemove: throttle((view: EditorView, e: MouseEvent) => {
                    let hover: HoverState = null;

                    if (
                        e.target instanceof Element &&
                        e.target.closest('td,th') &&
                        e.target.closest(`.${FOCUSED_CLASSNAME}`)
                    ) {
                        const $pos =
                            (() => {
                                const td = e.target.closest('td,th');
                                const domPos = td && view.posAtDOM(td, 0);
                                return domPos === null ? null : view.state.doc.resolve(domPos);
                            })() ??
                            (() => {
                                const pos = view.posAtCoords({left: e.x, top: e.y});
                                return pos && view.state.doc.resolve(pos.pos);
                            })();

                        const tcell = $pos && findParentNodeClosestToPos($pos, isTableCellNode);
                        const table = $pos && findParentNodeClosestToPos($pos, isTableNode);

                        const tableDesc = table && TableDesc.create(table.node);
                        const cellInfo = tcell && tableDesc?.getCellInfo(tcell.node);

                        if (cellInfo) {
                            hover = {
                                tablePos: table!.pos,
                                rowIdx: cellInfo.row,
                                columnIdx: cellInfo.column,
                            } satisfies HoverState;

                            {
                                const rowFirstCell = tableDesc!.rowsDesc[hover.rowIdx].cells[0];
                                if (rowFirstCell.type === 'virtual')
                                    hover.rowIdx = rowFirstCell.rowspan![0];
                            }

                            {
                                const colFirstCell = tableDesc!.rowsDesc[0].cells[hover.columnIdx];
                                if (colFirstCell.type === 'virtual')
                                    hover.columnIdx = colFirstCell.colspan![1];
                            }
                        }
                    }

                    if (shouldUpdateState(pluginKey.getState(view.state)?.hover || null, hover)) {
                        const meta: Meta = {newState: hover};
                        view.dispatch(view.state.tr.setMeta(pluginKey, meta));
                    }
                }, 100),
            },
        },
    });
};

function updateAfterChanges(state: EditorState, prev?: undefined, dragging?: boolean): PluginState;
function updateAfterChanges(tr: Transaction, prev: PluginState, dragging?: boolean): PluginState;
function updateAfterChanges(
    tr: EditorState | Transaction,
    prev?: PluginState,
    dragging?: boolean,
): PluginState {
    if (tr.selection instanceof TableCellSelection) {
        const {selection} = tr;
        const decorations =
            dragging !== undefined &&
            selection.geometry.table.type === yfmTableType(tr.doc.type.schema)
                ? DecorationSet.create(tr.doc, [
                      Decoration.node(
                          selection.tablePos,
                          selection.tablePos + selection.geometry.table.nodeSize,
                          {},
                          {[decoTypeKey]: DecoType.CellSelection, dragging},
                      ),
                  ])
                : DecorationSet.empty;
        return {hover: null, activeTablePos: null, decorations};
    }

    const table =
        findParentNode(isTableNode)(tr.selection) ||
        findSelectedNodeOfType(yfmTableType(tr.doc.type.schema))(tr.selection);
    if (table) {
        const tableFrom = table.pos;
        const tableTo = tableFrom + table.node.nodeSize;
        const decos = prev
            ? prev.decorations
                  .map((tr as Transaction).mapping, tr.doc)
                  .find(
                      tableFrom,
                      tableTo,
                      (spec) =>
                          spec[decoTypeKey] === DecoType.ShowRowControl ||
                          spec[decoTypeKey] === DecoType.ShowColumnControl,
                  )
            : [];
        return {
            hover: null,
            activeTablePos: table.pos,
            decorations: DecorationSet.create(tr.doc, [
                ...decos,
                Decoration.node(
                    table.pos,
                    table.pos + table.node.nodeSize,
                    {class: FOCUSED_CLASSNAME},
                    {[decoTypeKey]: DecoType.FocusTable},
                ),
            ]),
        };
    } else {
        return {
            hover: null,
            activeTablePos: null,
            decorations: DecorationSet.empty,
        };
    }
}
