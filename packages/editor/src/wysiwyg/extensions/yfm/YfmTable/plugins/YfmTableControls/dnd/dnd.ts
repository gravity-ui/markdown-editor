import {type Node, Slice} from '#pm/model';
import {TextSelection} from '#pm/state';
import {findParentNodeClosestToPos} from '#pm/utils';
import type {EditorView} from '#pm/view';
import type {Logger} from 'src/common/logger';
import {throttleMouseMove} from 'src/common/utils/throttle-mouse-move';
import {isTableNode} from 'src/wysiwyg/utils/table';
import {
    type CellPos,
    type TableColumnRange,
    TableDesc,
    type TableDescBinded,
    type TableRowRange,
} from 'src/wysiwyg/utils/table/table-desc';

import {YfmTableAttr} from '../../../YfmTableSpecs/const';
import {clearAllSelections, selectDraggedColumn, selectDraggedRow} from '../plugins/dnd-plugin';
import {hideHoverDecos} from '../plugins/focus-plugin-key';
import {getSelectedCellsForColumns, getSelectedCellsForRows} from '../utils';

import {DnDAutoScroller} from './dnd-auto-scroll';
import {
    type DropCursor,
    type DropCursorParams,
    TableColumnDropCursor,
    TableRowDropCursor,
} from './dnd-drop-cursor';
import {YfmTableDnDGhost} from './dnd-ghost';

import './dnd.scss';

const MOUSE_MOVE_DEBOUNCE = 100; // ms
const DRAG_START_THRESHOLD = 4; // px

type PageCoords = Pick<MouseEvent, 'pageX' | 'pageY'>;

export type DnDControlHandler = {
    canDrag(): boolean;
    control_handleMouseDown: React.MouseEventHandler<HTMLButtonElement>;
    control_handleMouseMove: React.MouseEventHandler<HTMLButtonElement>;
    control_handleMouseUp: React.MouseEventHandler<HTMLButtonElement>;
    control_handleMouseLeave: React.MouseEventHandler<HTMLButtonElement>;
};

interface TableHandler {
    update(node: Node): void;
    destroy(): void;
}

export type YfmTableDnDHandlerParams = {
    cellNode: Node;
    cellGetPos: () => number | undefined;
    logger: Logger.ILogger;
    dropCursor?: DropCursorParams;
};

export class YfmTableDnDHandler implements TableHandler {
    private readonly _rowHandler: YfmTableRowDnDHandler;
    private readonly _columnHandler: YfmTableColumnDnDHandler;

    get row(): DnDControlHandler {
        return this._rowHandler;
    }

    get column(): DnDControlHandler {
        return this._columnHandler;
    }

    constructor(view: EditorView, params: YfmTableDnDHandlerParams) {
        this._rowHandler = new YfmTableRowDnDHandler(view, params);
        this._columnHandler = new YfmTableColumnDnDHandler(view, params);
    }

    update(node: Node): void {
        this._rowHandler.update(node);
        this._columnHandler.update(node);
    }

    destroy(): void {
        this._rowHandler.destroy();
        this._columnHandler.destroy();
    }
}

abstract class YfmTableDnDAbstractHandler<Cursor extends DropCursor>
    implements TableHandler, DnDControlHandler
{
    protected readonly _cellGetPos: () => number | undefined;
    protected readonly _editorView: EditorView;
    protected readonly _logger: Logger.ILogger;
    protected readonly _dropCursor: Cursor;
    protected _cleanupDrag?: () => void;

    private __cellNode: Node;
    private __dragging = false;
    private __destroyed = false;
    private __dragMouseDown: false | PageCoords = false;

    constructor(
        view: EditorView,
        params: Omit<YfmTableDnDHandlerParams, 'dropCursor'> & {dropCursor: Cursor},
    ) {
        this._editorView = view;
        this.__cellNode = params.cellNode;
        this._cellGetPos = params.cellGetPos;
        this._logger = params.logger;
        this._dropCursor = params.dropCursor;
    }

    update(cellnode: Node) {
        this.__cellNode = cellnode;
    }

    destroy() {
        this.__destroyed = true;
        this._clearDragging(false);
    }

    abstract canDrag(): boolean;

    control_handleMouseDown: React.MouseEventHandler<HTMLButtonElement> = (event) => {
        this.__dragMouseDown = {pageX: event.pageX, pageY: event.pageY};
        this._dropCursor.clear();
    };

    control_handleMouseUp: React.MouseEventHandler<HTMLButtonElement> = () => {
        this.__dragMouseDown = false;
    };

    control_handleMouseLeave: React.MouseEventHandler<HTMLButtonElement> = () => {
        this.__dragMouseDown = false;
    };

    control_handleMouseMove: React.MouseEventHandler<HTMLButtonElement> = (event) => {
        if (!this._dragMouseDown || !isDragThresholdPassed(this._dragMouseDown, event)) return;

        if (this._editorView.dragging || this._dragging) return;
        this._startDragging(event);
    };

    protected get _cellNode(): Node {
        return this.__cellNode;
    }

    protected get _dragging() {
        return this.__dragging;
    }

    protected set _dragging(val: boolean) {
        this.__dragging = val;
    }

    protected get _destroyed() {
        return this.__destroyed;
    }

    protected get _dragMouseDown() {
        return this.__dragMouseDown;
    }

    protected abstract _startDragging(event: React.MouseEvent): void;

    protected _getTableDescAndCellInfo() {
        const tcellPos = this._cellGetPos();
        const tableNode =
            tcellPos === undefined
                ? undefined
                : findParentNodeClosestToPos(
                      this._editorView.state.doc.resolve(tcellPos),
                      isTableNode,
                  );
        const tableDesc = tableNode && TableDesc.create(tableNode.node)?.bind(tableNode.pos);
        const cellInfo = tableDesc?.base.getCellInfo(this._cellNode);
        return cellInfo
            ? {
                  cellPos: tcellPos!,
                  table: tableNode!,
                  tableDesc: tableDesc!,
                  cellInfo,
              }
            : null;
    }

    protected _clearDragging(clearDecorations?: boolean) {
        this._cleanupDrag?.();
        this._cleanupDrag = undefined;
        this.__dragging = false;
        this.__dragMouseDown = false;
        this._dropCursor.clear();
        this._editorView.dragging = null;
        if (clearDecorations !== false)
            this._editorView.dispatch(clearAllSelections(this._editorView.state.tr));
    }
}

class YfmTableRowDnDHandler extends YfmTableDnDAbstractHandler<TableRowDropCursor> {
    constructor(view: EditorView, params: YfmTableDnDHandlerParams) {
        super(view, {
            ...params,
            logger: params.logger.nested({component: 'row-dnd-handler'}),
            dropCursor: new TableRowDropCursor(view, params.dropCursor),
        });
    }

    canDrag(): boolean {
        const res = this._getTableDescAndCellInfo();
        if (!res) return false;
        if (res.tableDesc.base.isHeaderRow(res.cellInfo.row)) return false;
        const rowRange = res.tableDesc.base.getRowRangeByRowIdx(res.cellInfo.row);
        return rowRange.safeTopBoundary && rowRange.safeBottomBoundary;
    }

    protected _startDragging = (event: React.MouseEvent) => {
        const info = this._getTableDescAndCellInfo();
        if (!info) return;

        const {tableDesc, cellInfo} = info;
        if (tableDesc.base.isHeaderRow(cellInfo.row)) return;

        const rowRanges = tableDesc.base.getRowRanges();
        const currRowRange = tableDesc.base.getRowRangeByRowIdx(cellInfo.row);
        if (!currRowRange.safeTopBoundary || !currRowRange.safeBottomBoundary) return;

        this._dragging = true;
        this._logger.event({event: 'row-drag-start'});

        {
            const {tr} = this._editorView.state;
            hideHoverDecos(tr);
            selectDraggedRow(tr, getSelectedCellsForRows(info.tableDesc, currRowRange));
            this._editorView.dispatch(tr);
            if (this._destroyed) return;
        }

        {
            const from = tableDesc.getPosForRow(currRowRange.startIdx).from;
            const to = tableDesc.getPosForRow(currRowRange.endIdx).to;
            this._editorView.dragging = {
                move: true,
                slice: this._editorView.state.doc.slice(from, to, false),
            };
        }

        const draggedRangeIdx = rowRanges.indexOf(currRowRange);

        const ghost = new YfmTableDnDGhost(this._editorView, {
            type: 'row',
            initial: event,
            rangeIdx: draggedRangeIdx,
            tableDesc,
        });

        const scrollContainer = findScrollableAncestor(this._editorView.dom, 'vertical');
        const autoScroller = scrollContainer
            ? new DnDAutoScroller(scrollContainer, 'vertical')
            : null;

        const updateCursor = throttleMouseMove(
            (move) => this._moveDragging(move, {rangeIdx: draggedRangeIdx, tableDesc}),
            MOUSE_MOVE_DEBOUNCE,
            {leading: false},
        );

        const onMove = (move: MouseEvent) => {
            ghost.move(move);
            autoScroller?.update(move.clientX, move.clientY);
            updateCursor(move);
        };
        const onMouseUp = () => {
            updateCursor.flush();
            this._endDragging(currRowRange, tableDesc);
        };

        const document = this._editorView.dom.ownerDocument;
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onMouseUp);
        this._cleanupDrag = () => {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onMouseUp);
            updateCursor.cancel();
            autoScroller?.destroy();
            ghost.destroy();
        };
    };

    private _moveDragging(
        event: MouseEvent,
        {
            rangeIdx,
            tableDesc: initialTableDesc,
        }: {
            rangeIdx: number;
            tableDesc: TableDescBinded;
        },
    ) {
        if (this._destroyed || !this._dragging) return;

        const info = this._getTableDescAndCellInfo();
        if (!info || info.tableDesc.base !== initialTableDesc.base) {
            this._clearDragging();
            return;
        }

        const {tableDesc} = info;
        const ranges = tableDesc.base.getRowRanges();

        const boxes = ranges.map((range: Readonly<TableRowRange>) => {
            const firstRowStartPos = tableDesc.getPosForRow(range.startIdx).from;
            const lastRowPos = tableDesc.getPosForRow(range.endIdx);
            const lastRowStartPos = lastRowPos.from;
            const lastRowEndPos = lastRowPos.to;

            const firstRowElem = this._editorView.domAtPos(firstRowStartPos + 1).node as Element;
            const firstRowBox = firstRowElem.getBoundingClientRect();

            const lastRowElem = this._editorView.domAtPos(lastRowStartPos + 1).node as Element;
            const lastRowBox = lastRowElem.getBoundingClientRect();

            return {
                pos: {from: firstRowStartPos, to: lastRowEndPos},
                rect: {
                    top: firstRowBox.top,
                    bottom: lastRowBox.bottom,
                },
                safeTopBoundary: range.safeTopBoundary,
                safeBottomBoundary: range.safeBottomBoundary,
            };
        });

        const pos = ((): number | null => {
            const {clientY} = event;
            const draggedRangeBox = boxes[rangeIdx];
            const isDraggedFirst = rangeIdx === 0;
            const isDraggedLast = rangeIdx === boxes.length - 1;

            if (!isDraggedFirst && clientY < draggedRangeBox.rect.top) {
                for (const box of boxes.slice(0, rangeIdx).reverse()) {
                    if (clientY < box.rect.top) continue;
                    if (!box.safeTopBoundary) continue;
                    return box.pos.from;
                }
                return boxes[0].pos.from;
            }

            if (!isDraggedLast && clientY > draggedRangeBox.rect.bottom) {
                for (const box of boxes.slice(rangeIdx + 1)) {
                    if (clientY > box.rect.bottom) continue;
                    if (!box.safeBottomBoundary) continue;
                    return box.pos.to;
                }
                return boxes.at(-1)!.pos.to;
            }

            return null;
        })();

        if (typeof pos === 'number') this._dropCursor.setPos(pos);
        else this._dropCursor.clear();
    }

    private _endDragging(draggedRange: Readonly<TableRowRange>, initialTableDesc: TableDescBinded) {
        if (this._destroyed || !this._dragging) return;

        const point = this._dropCursor.getPos();
        this._clearDragging();
        this._logger.event({event: 'row-drag-end'});

        if (point === null) {
            this._editorView.focus();
            return;
        }

        const info = this._getTableDescAndCellInfo();
        if (!info || info.tableDesc.base !== initialTableDesc.base) {
            this._editorView.focus();
            return;
        }

        const rangeFrom = info.tableDesc.getPosForRow(draggedRange.startIdx).from;
        const rangeTo = info.tableDesc.getPosForRow(draggedRange.endIdx).to;
        if (point === rangeFrom || point === rangeTo) {
            this._editorView.focus();
            return;
        }

        const insertIdx = ((): number => {
            const total = info.tableDesc.base.rows;
            for (let i = 0; i < total; i++) {
                const {from, to} = info.tableDesc.getPosForRow(i);
                if (point === from) return i;
                if (point === to) return i + 1;
            }
            return -1;
        })();

        const tablePos = info.tableDesc.pos;
        const prevHeaderRows = info.tableDesc.base.headerRows;
        const nextHeaderRows = ((): number => {
            if (prevHeaderRows <= 0 || insertIdx < 0) return prevHeaderRows;
            const from = draggedRange.startIdx;
            const to = draggedRange.endIdx + 1;
            // dragged downwards
            if (insertIdx > to && from < prevHeaderRows) return from;
            // dragged upwards into (or above) the header block
            if (insertIdx < from && insertIdx < prevHeaderRows) return insertIdx;
            return prevHeaderRows;
        })();

        const {tr} = this._editorView.state;
        if (nextHeaderRows !== prevHeaderRows) {
            tr.setNodeAttribute(tablePos, YfmTableAttr.HeaderRows, nextHeaderRows);
        }
        const fragment = tr.doc.slice(rangeFrom, rangeTo, false).content;
        if (point > rangeFrom) {
            tr.insert(point, fragment);
            tr.delete(rangeFrom, rangeTo);
        } else {
            tr.delete(rangeFrom, rangeTo);
            tr.insert(point, fragment);
        }
        tr.setSelection(TextSelection.near(tr.doc.resolve(tr.mapping.map(point + 1)), 1));
        tr.scrollIntoView();
        this._editorView.dispatch(tr);

        this._editorView.focus();
    }
}

class YfmTableColumnDnDHandler extends YfmTableDnDAbstractHandler<TableColumnDropCursor> {
    constructor(view: EditorView, params: YfmTableDnDHandlerParams) {
        super(view, {
            ...params,
            logger: params.logger.nested({component: 'column-dnd-handler'}),
            dropCursor: new TableColumnDropCursor(view, params.dropCursor),
        });
    }

    canDrag(): boolean {
        const res = this._getTableDescAndCellInfo();
        if (!res) return false;
        const columnRange = res.tableDesc.base.getColumnRangeByColumnIdx(res.cellInfo.column);
        return columnRange.safeLeftBoundary && columnRange.safeRightBoundary;
    }

    protected _startDragging(event: React.MouseEvent) {
        const info = this._getTableDescAndCellInfo();
        if (!info) return;

        const {tableDesc, cellInfo} = info;
        const draggedRangeIdx = tableDesc.base.getColumnRangeIdxByColumnIdx(cellInfo.column);
        const currColumnRange = tableDesc.base.getColumnRanges()[draggedRangeIdx];
        if (!currColumnRange.safeLeftBoundary || !currColumnRange.safeRightBoundary) return;

        const {node: tableElem} = this._editorView.domAtPos(tableDesc.pos + 1);
        if (!(tableElem instanceof HTMLElement)) return;
        const rtl = getComputedStyle(tableElem).direction === 'rtl';

        this._dragging = true;
        this._logger.event({event: 'column-drag-start'});

        {
            const {tr} = this._editorView.state;
            hideHoverDecos(tr);
            selectDraggedColumn(tr, getSelectedCellsForColumns(tableDesc, currColumnRange));
            this._editorView.dispatch(tr);
            if (this._destroyed) return;
        }
        {
            this._editorView.dragging = {
                move: true,
                slice: Slice.empty,
            };
        }

        const ghost = new YfmTableDnDGhost(this._editorView, {
            type: 'column',
            direction: rtl ? 'rtl' : 'ltr',
            initial: event,
            rangeIdx: draggedRangeIdx,
            tableDesc,
        });

        const autoScroller = new DnDAutoScroller(tableElem, 'horizontal');

        const getDropTarget = (move: MouseEvent) =>
            this._getDropTarget(move.clientX, draggedRangeIdx, tableDesc, rtl);
        const updateCursor = throttleMouseMove(
            (move) => {
                const target = getDropTarget(move);
                if (target) this._dropCursor.showAt(target.x, tableElem);
                else this._dropCursor.clear();
            },
            MOUSE_MOVE_DEBOUNCE,
            {leading: false},
        );

        let lastMove = event.nativeEvent;
        const onMove = (move: MouseEvent) => {
            lastMove = move;
            ghost.move(move);
            autoScroller.update(move.clientX, move.clientY);
            updateCursor(move);
        };
        // Scrolling can move another column under a stationary pointer.
        const onScroll = () => updateCursor(lastMove);
        const onMouseUp = (up: MouseEvent) => {
            this._endDragging(currColumnRange, tableDesc, getDropTarget(up)?.column);
        };

        const document = this._editorView.dom.ownerDocument;
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onMouseUp);
        tableElem.addEventListener('scroll', onScroll);
        this._cleanupDrag = () => {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onMouseUp);
            tableElem.removeEventListener('scroll', onScroll);
            updateCursor.cancel();
            autoScroller.destroy();
            ghost.destroy();
        };
    }

    private _getDropTarget(
        clientX: number,
        rangeIdx: number,
        initialTableDesc: TableDescBinded,
        rtl: boolean,
    ) {
        const info = this._getTableDescAndCellInfo();
        if (!info || info.tableDesc.base !== initialTableDesc.base) {
            this._clearDragging();
            return null;
        }

        const {tableDesc} = info;
        const ranges = tableDesc.base.getColumnRanges();
        const isBefore = (a: number, b: number) => (rtl ? a > b : a < b);
        const getBox = (index: number) => {
            const cell = tableDesc.getPosForCell(0, ranges[index].startIdx);
            const pos = getCellPos(cell, 'start');
            const element = this._editorView.domAtPos(pos + 1).node as Element;
            const {left, right} = element.getBoundingClientRect();
            return rtl ? {start: right, end: left} : {start: left, end: right};
        };

        const source = getBox(rangeIdx);
        if (isBefore(clientX, source.start)) {
            for (let i = rangeIdx - 1; i >= 0; i--) {
                if (!ranges[i].safeLeftBoundary) continue;
                const {start} = getBox(i);
                if (i === 0 || !isBefore(clientX, start)) {
                    return {column: ranges[i].startIdx, x: start};
                }
            }
        } else if (isBefore(source.end, clientX)) {
            for (let i = rangeIdx + 1; i < ranges.length; i++) {
                if (!ranges[i].safeRightBoundary) continue;
                const {end} = getBox(i);
                if (i === ranges.length - 1 || !isBefore(end, clientX)) {
                    return {column: ranges[i].endIdx + 1, x: end};
                }
            }
        }
        return null;
    }

    private _endDragging(
        draggedRange: Readonly<TableColumnRange>,
        initialTableDesc: TableDescBinded,
        targetColumnIndex: number | undefined,
    ) {
        if (this._destroyed || !this._dragging) return;

        this._clearDragging();
        this._logger.event({event: 'column-drag-end'});

        const info = this._getTableDescAndCellInfo();
        if (
            targetColumnIndex === undefined ||
            !info ||
            info.tableDesc.base !== initialTableDesc.base
        ) {
            this._editorView.focus();
            return;
        }

        const {tr} = this._editorView.state;

        for (let rowIdx = 0; rowIdx < info.tableDesc.rows; rowIdx++) {
            const from = getCellPos(
                info.tableDesc.getPosForCell(rowIdx, draggedRange.startIdx),
                'start',
            );
            const to = getCellPos(info.tableDesc.getPosForCell(rowIdx, draggedRange.endIdx), 'end');
            if (from === to) continue;

            let targetPos;
            if (targetColumnIndex === info.tableDesc.cols) {
                targetPos = info.tableDesc.getPosForRow(rowIdx).to - 1;
            } else if (targetColumnIndex === 0) {
                targetPos = info.tableDesc.getPosForRow(rowIdx).from + 1;
            } else {
                targetPos = getCellPos(
                    info.tableDesc.getPosForCell(rowIdx, targetColumnIndex),
                    'start',
                );
            }

            if (targetPos !== from && targetPos !== to) {
                const fragment = tr.doc.slice(from, to, false).content;
                tr.insert(tr.mapping.map(targetPos), fragment);
                tr.delete(tr.mapping.map(from), tr.mapping.map(to));
            }
        }

        this._editorView.dispatch(tr.scrollIntoView());
        this._editorView.focus();
    }
}

function getCellPos(pos: CellPos, dir: 'start' | 'end'): number {
    if (pos.type === 'virtual') return pos.closestPos;
    return dir === 'start' ? pos.from : pos.to;
}

function isDragThresholdPassed(init: PageCoords, curr: PageCoords): boolean {
    return (
        Math.abs(init.pageX - curr.pageX) >= DRAG_START_THRESHOLD ||
        Math.abs(init.pageY - curr.pageY) >= DRAG_START_THRESHOLD
    );
}

function findScrollableAncestor(
    element: HTMLElement,
    axis: 'vertical' | 'horizontal',
): HTMLElement | null {
    const prop = axis === 'vertical' ? 'overflowY' : 'overflowX';
    let current = element.parentElement;

    while (current && current !== document.documentElement) {
        const overflow = getComputedStyle(current)[prop];
        if (overflow === 'auto' || overflow === 'scroll') {
            const hasScroll =
                axis === 'vertical'
                    ? current.scrollHeight > current.clientHeight
                    : current.scrollWidth > current.clientWidth;
            if (hasScroll) return current;
        }
        current = current.parentElement;
    }

    const docEl = element.ownerDocument.documentElement;
    const hasDocScroll =
        axis === 'vertical'
            ? docEl.scrollHeight > docEl.clientHeight
            : docEl.scrollWidth > docEl.clientWidth;
    if (hasDocScroll) return docEl;

    return null;
}
