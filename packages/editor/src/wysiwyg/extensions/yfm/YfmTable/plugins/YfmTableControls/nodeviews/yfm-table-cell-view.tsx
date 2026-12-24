import iterate from 'es-toolkit/compat/range';
import {closeHistory} from 'prosemirror-history';
import type {Command} from 'prosemirror-state';

import {getLoggerFromState} from '#core';
import type {Node} from '#pm/model';
import {findParentNodeClosestToPos} from '#pm/utils';
import type {Decoration, EditorView, NodeView, NodeViewConstructor} from '#pm/view';
import type {Logger} from 'src/common/logger';
import {ErrorLoggerBoundary} from 'src/common/react-utils/ErrorBoundary';
import {getReactRendererFromState} from 'src/wysiwyg/extensions/behavior/ReactRenderer';
import {isTableNode} from 'src/wysiwyg/utils/table';
import {
    type TableColumnRange,
    TableDesc,
    type TableDescBinded,
    type TableRowRange,
} from 'src/wysiwyg/utils/table/table-desc';

import {getCellBackgroundClass} from '../../../YfmTableSpecs/dom';
import {getCellAlignmentAxes} from '../../../YfmTableSpecs/utils';
import {YfmTableAttr} from '../../../const';
import {removeYfmTable} from '../actions';
import {clearCells} from '../commands/clear-cells';
import {duplicateRange} from '../commands/duplicate-range';
import {insertEmptyColumn} from '../commands/insert-empty-column';
import {insertEmptyRow} from '../commands/insert-empty-row';
import {removeColumnRange} from '../commands/remove-column-range';
import {removeRowRange} from '../commands/remove-row-range';
import {
    type AlignmentChange,
    getCellAlignment,
    setCellAlignment,
} from '../commands/set-cell-alignment';
import {setCellBg} from '../commands/set-cell-bg';
import {canMakeRowHeader, toggleHeaderRows} from '../commands/toggle-header-rows';
import {FloatingMenuControl} from '../components/FloatingMenuControl';
import {
    YfmTableDecorationType as DecoType,
    YfmTableDecorationTypeKey as decoTypeKey,
} from '../const';
import {YfmTableDnDHandler} from '../dnd/dnd';
import type {DropCursorParams} from '../dnd/dnd-drop-cursor';
import {
    activateColumns,
    activateRows,
    deactivateColumn,
    deactivateRow,
} from '../plugins/dnd-plugin';
import {dispatchCellAction, getSelectedCellsForColumns, getSelectedCellsForRows} from '../utils';

import './yfm-table-cell-view.scss';

const dropCursorParams: DropCursorParams = {
    color: 'var(--g-color-line-brand)',
    width: 2,
};

type GetPos = () => number | undefined;
type YfmTableCellViewOptions = {
    dndEnabled: boolean;
    cellAlignmentEnabled: boolean;
    headerRowsEnabled: boolean;
};

export const yfmTableCellView =
    (opts: YfmTableCellViewOptions): NodeViewConstructor =>
    (node, view, getPos, decorations): NodeView => {
        return new YfmTableCellView(node, view, getPos, decorations, opts);
    };

class YfmTableCellView implements NodeView {
    dom: HTMLElement;
    contentDOM: HTMLElement;

    private _node: Node;
    private readonly _view: EditorView;
    private readonly _getPos: GetPos;
    private readonly _renderer;
    private readonly _logger: Logger.ILogger;
    private readonly _dndEnabled: boolean;
    private readonly _headerRowsEnabled: boolean;

    private _isHeader: boolean;
    private _decoRowUniqKey: number | null = null;
    private _decoColumnUniqKey: number | null = null;
    private _cellInfo: null | {
        tablePos: number;
        rowIndex: number;
        columnIndex: number;
        rowRange: Readonly<TableRowRange>;
        columnRange: Readonly<TableColumnRange>;
        showRowControl: boolean;
        showColumnControl: boolean;
        isRowHeader: boolean;
        canToggleRowHeader: boolean;
    };
    private _dndHandler: YfmTableDnDHandler | null;

    constructor(
        node: Node,
        view: EditorView,
        getPos: GetPos,
        decorations: readonly Decoration[],
        opts: YfmTableCellViewOptions,
    ) {
        this._node = node;
        this._view = view;
        this._getPos = getPos;

        this._logger = getLoggerFromState(view.state).nested({
            node: 'yfm-table',
        });
        this._dndEnabled = opts.dndEnabled;
        this._headerRowsEnabled = opts.headerRowsEnabled;

        this._isHeader = this._computeIsHeader(undefined);
        this.dom = document.createElement('td');
        this._updateDom();

        this.contentDOM = this.dom;

        this._cellInfo = null;
        this._dndHandler = null;
        this._renderer = getReactRendererFromState(view.state).createItem(
            'yfm-table-cell-view',
            () => {
                if (!this._cellInfo) return null;

                const {showRowControl, showColumnControl, rowRange, columnRange, tablePos} =
                    this._cellInfo;

                const tableElem = this._view.domAtPos(tablePos + 1).node as Element;

                // TODO: Check the background of all cells in the range.
                const currentCellBg = this._node.attrs[YfmTableAttr.CellBg] || null;

                return (
                    <ErrorLoggerBoundary>
                        {showRowControl && (
                            <FloatingMenuControl
                                type="row"
                                cellElement={this.dom}
                                tableElement={tableElem}
                                dndHandler={this._dndHandler?.row}
                                multiple={rowRange.rowsCount > 1}
                                onMenuOpenToggle={this._onRowControlOpenToggle}
                                onDuplicateRangeClick={
                                    this._getDuplicateCommand('row')?.(this._view.state)
                                        ? this._onRowDuplicateClick
                                        : undefined
                                }
                                onClearCellsClick={this._onRowClearCellsClick}
                                onInsertBeforeClick={this._onRowInsertBeforeClick}
                                onInsertAfterClick={this._onRowInsertAfterClick}
                                onRemoveRangeClick={this._onRowRemoveRangeClick}
                                onRemoveTableClick={this._onRemoveTableClick}
                                isRowHeader={this._cellInfo.isRowHeader}
                                onRowHeaderChange={
                                    this._cellInfo.canToggleRowHeader
                                        ? this._onRowHeaderChange
                                        : undefined
                                }
                                currentCellBg={currentCellBg}
                                onCellBgChange={(bg) => this._setCellBg('row', bg)}
                                getAlignment={() => this._getAlignment('row')}
                                onAlignmentChange={
                                    opts.cellAlignmentEnabled
                                        ? (change) => this._setAlignment('row', change)
                                        : undefined
                                }
                            />
                        )}
                        {showColumnControl && (
                            <FloatingMenuControl
                                type="column"
                                cellElement={this.dom}
                                tableElement={tableElem}
                                dndHandler={this._dndHandler?.column}
                                multiple={columnRange.columnsCount > 1}
                                onMenuOpenToggle={this._onColumnControlOpenToggle}
                                onDuplicateRangeClick={
                                    this._getDuplicateCommand('column')?.(this._view.state)
                                        ? this._onColumnDuplicateClick
                                        : undefined
                                }
                                onClearCellsClick={this._onColumnClearCellsClick}
                                onInsertBeforeClick={this._onColumnInsertBeforeClick}
                                onInsertAfterClick={this._onColumnInsertAfterClick}
                                onRemoveRangeClick={this._onColumnRemoveRangeClick}
                                onRemoveTableClick={this._onRemoveTableClick}
                                currentCellBg={currentCellBg}
                                onCellBgChange={(bg) => this._setCellBg('column', bg)}
                                getAlignment={() => this._getAlignment('column')}
                                onAlignmentChange={
                                    opts.cellAlignmentEnabled
                                        ? (change) => this._setAlignment('column', change)
                                        : undefined
                                }
                            />
                        )}
                    </ErrorLoggerBoundary>
                );
            },
        );

        this.update(node, decorations);
    }

    update(node: Node, decorations: readonly Decoration[]): boolean {
        const prev = this._node;
        this._node = node;

        const cellInfo = this._getCellInfo();
        this._isHeader = this._computeIsHeader(cellInfo);
        this._updateDom(prev);

        if (cellInfo && (cellInfo.cell.row === 0 || cellInfo.cell.column === 0)) {
            const desc = cellInfo.tableDesc.base;
            const isRowHeader = desc.isHeaderRow(cellInfo.cell.row);
            const info: YfmTableCellView['_cellInfo'] = (this._cellInfo = {
                tablePos: cellInfo.table.pos,
                rowIndex: cellInfo.cell.row,
                columnIndex: cellInfo.cell.column,
                showRowControl: false as boolean,
                showColumnControl: false as boolean,
                rowRange: desc.getRowRangeByRowIdx(cellInfo.cell.row),
                columnRange: desc.getColumnRangeByColumnIdx(cellInfo.cell.column),
                isRowHeader,
                canToggleRowHeader:
                    this._headerRowsEnabled &&
                    (isRowHeader || canMakeRowHeader(desc, cellInfo.cell.row)),
            });

            for (const deco of decorations) {
                const type = deco.spec[decoTypeKey];

                info.showRowControl ||= type === DecoType.ShowRowControl;
                info.showRowControl ||= type === DecoType.OpenRowMenu;

                info.showColumnControl ||= type === DecoType.ShowColumnControl;
                info.showColumnControl ||= type === DecoType.OpenColumnMenu;
            }

            if (this._dndEnabled && !this._dndHandler)
                this._dndHandler = new YfmTableDnDHandler(this._view, {
                    cellNode: node,
                    cellGetPos: this._getPos,
                    logger: this._logger,
                    dropCursor: dropCursorParams,
                });
            this._dndHandler?.update(node);
        } else {
            this._cellInfo = null;
            this._dndHandler?.destroy();
            this._dndHandler = null;
        }

        this._renderer.rerender();

        return true;
    }

    destroy() {
        this._dndHandler?.destroy();
        this._dndHandler = null;
        this._renderer.remove();

        this._onRowControlOpenToggle(false);
        this._onColumnControlOpenToggle(false);
    }

    private _updateDom(prev?: Node) {
        if (this._isHeader) {
            if (this.dom.getAttribute('role') !== 'columnheader')
                this.dom.setAttribute('role', 'columnheader');
        } else if (this.dom.hasAttribute('role')) {
            this.dom.removeAttribute('role');
        }

        const prevBgClass = getCellBackgroundClass(prev?.attrs[YfmTableAttr.CellBg]);
        if (prevBgClass) this.dom.classList.remove(prevBgClass);

        if (this._node.attrs[YfmTableAttr.Colspan])
            this.dom.setAttribute('colspan', this._node.attrs[YfmTableAttr.Colspan]);
        else this.dom.removeAttribute('colspan');

        if (this._node.attrs[YfmTableAttr.Rowspan])
            this.dom.setAttribute('rowspan', this._node.attrs[YfmTableAttr.Rowspan]);
        else this.dom.removeAttribute('rowspan');

        const {halign, valign} = getCellAlignmentAxes(this._node.attrs);
        if (halign) this.dom.setAttribute(YfmTableAttr.CellHAlign, halign);
        else this.dom.removeAttribute(YfmTableAttr.CellHAlign);
        if (valign) this.dom.setAttribute(YfmTableAttr.CellVAlign, valign);
        else this.dom.removeAttribute(YfmTableAttr.CellVAlign);

        const bg = this._node.attrs[YfmTableAttr.CellBg];
        const bgClass = getCellBackgroundClass(bg);
        if (bgClass) this.dom.classList.add(bgClass);
        if (bg) this.dom.setAttribute(YfmTableAttr.CellBg, bg);
        else this.dom.removeAttribute(YfmTableAttr.CellBg);
    }

    private _onRowControlOpenToggle = (open: boolean) => {
        if (open === false) {
            if (this._decoRowUniqKey) {
                this._view.dispatch(deactivateRow(this._view.state.tr, this._decoRowUniqKey));
                this._decoRowUniqKey = null;
            }
            return;
        }

        this._logger.event({event: 'open-row-menu'});

        const info = this._getCellInfo();
        if (!info) return;

        this._decoRowUniqKey = Date.now();
        const rowRange = info.tableDesc.base.getRowRangeByRowIdx(info.cell.row);
        const tr = activateRows(this._view.state.tr, {
            controlCell: {from: info.pos, to: info.pos + this._node.nodeSize},
            cells: getSelectedCellsForRows(info.tableDesc, rowRange),
            uniqKey: this._decoRowUniqKey,
        });
        this._view.dispatch(tr);
    };

    private _onColumnControlOpenToggle = (open: boolean) => {
        if (open === false) {
            if (this._decoColumnUniqKey) {
                this._view.dispatch(deactivateColumn(this._view.state.tr, this._decoColumnUniqKey));
                this._decoColumnUniqKey = null;
            }
            return;
        }

        this._logger.event({event: 'open-column-menu'});

        const info = this._getCellInfo();
        if (!info) return;

        this._decoColumnUniqKey = Date.now();
        const columnRange = info.tableDesc.base.getColumnRangeByColumnIdx(info.cell.column);
        const tr = activateColumns(this._view.state.tr, {
            controlCell: {from: info.pos, to: info.pos + this._node.nodeSize},
            cells: getSelectedCellsForColumns(info.tableDesc, columnRange),
            uniqKey: this._decoColumnUniqKey,
        });
        this._view.dispatch(tr);
    };

    private _onRowDuplicateClick = () => this._duplicateRange('row');

    private _onColumnDuplicateClick = () => this._duplicateRange('column');

    private _duplicateRange(type: 'row' | 'column') {
        const view = this._view;
        const command = this._getDuplicateCommand(type);
        if (command?.(view.state, view.dispatch, view)) {
            view.dispatch(closeHistory(view.state.tr));
            this._logger.event({event: `${type}-duplicate`, source: `${type}-menu`});
        }
        view.focus();
    }

    private _getDuplicateCommand(type: 'row' | 'column'): Command | undefined {
        const info = this._getCellInfo();
        if (!info) return undefined;
        const rangeIdx =
            type === 'row'
                ? info.tableDesc.base.getRowRangeIdxByRowIdx(info.cell.row)
                : info.tableDesc.base.getColumnRangeIdxByColumnIdx(info.cell.column);
        return duplicateRange({tablePos: info.table.pos, type, rangeIdx});
    }

    private _onRowClearCellsClick = () => {
        this._logger.event({event: 'row-clear-cells', source: 'row-menu'});

        const info = this._getCellInfo();
        if (info) {
            const rowRange = info.tableDesc.base.getRowRangeByRowIdx(info.cell.row);
            clearCells({
                tablePos: info.table.pos,
                rows: iterate(rowRange.startIdx, rowRange.endIdx + 1),
            })(this._view.state, this._view.dispatch);
        }

        this._view.focus();
    };

    private _onColumnClearCellsClick = () => {
        this._logger.event({event: 'column-clear-cells', source: 'column-menu'});

        const info = this._getCellInfo();
        if (info) {
            const colRange = info.tableDesc.base.getColumnRangeByColumnIdx(info.cell.column);
            clearCells({
                tablePos: info.table.pos,
                cols: iterate(colRange.startIdx, colRange.endIdx + 1),
            })(this._view.state, this._view.dispatch);
        }

        this._view.focus();
    };

    private _getCellTargets(type: 'row' | 'column') {
        const info = this._getCellInfo();
        if (!info) return undefined;
        const {table, tableDesc, cell} = info;
        if (type === 'row') {
            const range = tableDesc.base.getRowRangeByRowIdx(cell.row);
            return {tablePos: table.pos, rows: iterate(range.startIdx, range.endIdx + 1)};
        }
        const range = tableDesc.base.getColumnRangeByColumnIdx(cell.column);
        return {tablePos: table.pos, cols: iterate(range.startIdx, range.endIdx + 1)};
    }

    private _getAlignment(type: 'row' | 'column') {
        const targets = this._getCellTargets(type);
        return targets ? getCellAlignment(this._view.state, targets, this._headerRowsEnabled) : {};
    }

    private _setAlignment(type: 'row' | 'column', change: AlignmentChange) {
        const view = this._view;
        const targets = this._getCellTargets(type);
        if (!targets || !view.editable) return;

        setCellAlignment(targets, change)(view.state, (tr) => {
            dispatchCellAction(view, tr);
            // FIXME: External changes to other cells do not update the open menu.
            this._renderer.rerender();
        });
        this._logger.event({
            event: `${type}-set-cell-alignment`,
            source: `${type}-menu`,
            ...change,
        });
    }

    private _setCellBg(type: 'row' | 'column', bg: string | null) {
        this._logger.event({
            event: `${type}-set-cell-bg`,
            source: `${type}-menu`,
            value: bg || 'no-color',
        });
        const targets = this._getCellTargets(type);
        if (targets) setCellBg({...targets, bg})(this._view.state, this._view.dispatch);
    }

    private _onRowInsertBeforeClick = () => {
        this._logger.event({event: 'row-insert-before', source: 'row-menu'});

        const info = this._getCellInfo();
        if (info) {
            const rowRange = info.tableDesc.base.getRowRangeByRowIdx(info.cell.row);
            this._insertRow(info.tableDesc, rowRange.startIdx, rowRange.startIdx);
        }

        this._view.focus();
    };

    private _onRowInsertAfterClick = () => {
        this._logger.event({event: 'row-insert-after', source: 'row-menu'});

        const info = this._getCellInfo();
        if (info) {
            const rowRange = info.tableDesc.base.getRowRangeByRowIdx(info.cell.row);
            this._insertRow(info.tableDesc, rowRange.endIdx + 1, rowRange.endIdx);
        }

        this._view.focus();
    };

    private _insertRow(tableDesc: TableDescBinded, rowIndex: number, sourceRowIndex: number) {
        insertEmptyRow({tablePos: tableDesc.pos, rowIndex, sourceRowIndex})(
            this._view.state,
            this._view.dispatch,
            this._view,
        );
    }

    private _onColumnInsertBeforeClick = () => {
        this._logger.event({event: 'column-insert-before', source: 'column-menu'});

        const info = this._getCellInfo();
        if (info) {
            const colRange = info.tableDesc.base.getColumnRangeByColumnIdx(info.cell.column);
            this._insertColumn(info.tableDesc, colRange.startIdx, colRange.startIdx);
        }

        this._view.focus();
    };

    private _onColumnInsertAfterClick = () => {
        this._logger.event({event: 'column-insert-after', source: 'column-menu'});

        const info = this._getCellInfo();
        if (info) {
            const colRange = info.tableDesc.base.getColumnRangeByColumnIdx(info.cell.column);
            this._insertColumn(info.tableDesc, colRange.endIdx + 1, colRange.endIdx);
        }

        this._view.focus();
    };

    private _insertColumn(tableDesc: TableDescBinded, colIndex: number, sourceColIndex: number) {
        insertEmptyColumn({tablePos: tableDesc.pos, colIndex, sourceColIndex})(
            this._view.state,
            this._view.dispatch,
            this._view,
        );
    }

    private _onRowRemoveRangeClick = () => {
        this._logger.event({event: 'row-remove', source: 'row-menu'});

        const info = this._getCellInfo();
        if (info) {
            const rangeIdx = info.tableDesc.base.getRowRangeIdxByRowIdx(info.cell.row);
            removeRowRange({tablePos: info.tableDesc.pos, rangeIdx})(
                this._view.state,
                this._view.dispatch,
                this._view,
            );
        }

        this._view.focus();
    };

    private _onColumnRemoveRangeClick = () => {
        this._logger.event({event: 'column-remove', source: 'column-menu'});

        const info = this._getCellInfo();
        if (info) {
            const rangeIdx = info.tableDesc.base.getColumnRangeIdxByColumnIdx(info.cell.column);
            removeColumnRange({tablePos: info.tableDesc.pos, rangeIdx})(
                this._view.state,
                this._view.dispatch,
                this._view,
            );
        }

        this._view.focus();
    };

    private _toggleHeaderRows(
        event: 'row-set-header' | 'row-unset-header',
        source: 'row-menu' | 'column-menu',
        getValue: (rowRange: Readonly<TableRowRange>) => number,
    ) {
        this._logger.event({event, source});

        const info = this._getCellInfo();
        if (info) {
            const rowRange = info.tableDesc.base.getRowRangeByRowIdx(info.cell.row);
            toggleHeaderRows({
                tablePos: info.table.pos,
                value: getValue(rowRange),
            })(this._view.state, this._view.dispatch);
        }

        this._view.focus();
    }

    private _onRowHeaderChange = (value: boolean) => {
        this._toggleHeaderRows(
            value ? 'row-set-header' : 'row-unset-header',
            'row-menu',
            (range) => (value ? range.endIdx + 1 : range.startIdx),
        );
    };

    private _onRemoveTableClick = () => {
        this._logger.event({event: 'table-remove'});

        const info = this._getCellInfo();
        if (info) {
            removeYfmTable(this._view.state, this._view.dispatch, this._view, {
                tablePos: info.table.pos,
                tableNode: info.table.node,
            });
        }

        this._view.focus();
    };

    private _computeIsHeader(cellInfo: ReturnType<YfmTableCellView['_getCellInfo']>): boolean {
        if (!this._headerRowsEnabled) return false;
        if (!cellInfo) return false;
        return cellInfo.tableDesc.base.isHeaderRow(cellInfo.cell.row);
    }

    private _getCellInfo(node: Node = this._node) {
        const table = this._getParentTable();
        const tableDesc = table ? TableDesc.create(table.node)?.bind(table.pos) : undefined;
        const cellInfo = tableDesc?.base.getCellInfo(node);
        return cellInfo
            ? {pos: this._getPos()!, table: table!, tableDesc: tableDesc!, cell: cellInfo}
            : undefined;
    }

    private _getParentTable = () => {
        const pos = this._getPos();
        return pos !== undefined
            ? findParentNodeClosestToPos(this._view.state.doc.resolve(pos), isTableNode)
            : undefined;
    };
}
