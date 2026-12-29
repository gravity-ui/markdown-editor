import {useEffect, useMemo, useRef, useState} from 'react';

import type {VirtualElement} from '@floating-ui/react';
import {
    ChevronsCollapseFromLines,
    ChevronsExpandToLines,
    EllipsisVertical,
} from '@gravity-ui/icons';
import {Button, Icon, useDirection} from '@gravity-ui/uikit';
import {DropdownMenu, Menu} from '@gravity-ui/uikit/legacy';

import type {EditorView} from '#pm/view';
import {i18n} from 'src/i18n/yfm-table';
import {TableCellSelection} from 'src/wysiwyg/utils/table/cell-selection/selection';

import {useRafThrottle} from '../../hooks/use-raf-throttle';
import {type CellAlignmentControlProps, CellAlignmentMenuItems} from '../CellAlignmentMenuItems';
import {CellBgMenuItem} from '../CellBgMenuItem';
import {FloatingPopup, type FloatingPopupRef} from '../FloatingPopup';
import {ClearMenuItem, InsertMenuItem, RemoveMenuItem} from '../TableMenuItems';

import {type SelectionRect, getSelectionControlPosition} from './selection-geometry';

export type CellSelectionControlProps = CellAlignmentControlProps & {
    view: EditorView;
    tableElement: Element;
    selection: TableCellSelection;
    onOpen: () => void;
    currentCellBg?: string | null;
    onCellBgChange: (color: string | null) => void;
    onMergeCellsClick?: () => void;
    onSplitCellsClick?: () => void;
    onClearCellsClick: () => void;
    onInsertRow: (position: 'before' | 'after') => void;
    onInsertColumn: (position: 'before' | 'after') => void;
    onRemoveRowsClick?: () => void;
    onRemoveColumnsClick?: () => void;
    onRemoveTableClick?: () => void;
};

export function CellSelectionControl({
    view,
    tableElement,
    selection,
    onOpen,
    currentCellBg,
    onCellBgChange,
    getAlignment,
    onAlignmentChange,
    onMergeCellsClick,
    onSplitCellsClick,
    onClearCellsClick,
    onInsertRow,
    onInsertColumn,
    onRemoveRowsClick,
    onRemoveColumnsClick,
    onRemoveTableClick,
}: CellSelectionControlProps) {
    const direction = useDirection();
    const [open, setOpen] = useState(false);
    const [visible, setVisible] = useState(false);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const popupRef = useRef<FloatingPopupRef>(null);
    const anchor = useMemo<VirtualElement>(
        () => ({
            contextElement: tableElement,
            getBoundingClientRect() {
                const buttonRect = buttonRef.current?.getBoundingClientRect();
                const ownerWindow = view.dom.ownerDocument.defaultView;
                if (!buttonRect || !ownerWindow) return new DOMRect();
                const cells = getSelectionCorners(view, tableElement);
                const position = getSelectionControlPosition(
                    cells.map((cell) => cell.getBoundingClientRect()),
                    getClippingRects(tableElement, view.dom, ownerWindow),
                    buttonRect,
                    direction,
                );
                setVisible(Boolean(position));
                if (!position) {
                    setOpen(false);
                    return new DOMRect();
                }
                return new DOMRect(position.left, position.top, buttonRect.width, 0);
            },
        }),
        [direction, tableElement, view],
    );

    useEffect(() => {
        if (open) onOpen();
    }, [open, onOpen]);

    const updatePosition = useRafThrottle(() => popupRef.current?.forceUpdate());

    useEffect(() => {
        const ownerDocument = view.dom.ownerDocument;
        if (!ownerDocument.defaultView) return undefined;
        const containers = getAncestors(tableElement);
        const onScroll = (event: Event) => {
            if (event.target !== ownerDocument && !containers.includes(event.target as Element))
                return;
            setOpen(false);
            updatePosition();
        };
        const observer = new ResizeObserver(updatePosition);
        for (const element of [...containers, ...getSelectionCorners(view, tableElement)]) {
            observer.observe(element);
        }
        if (buttonRef.current) observer.observe(buttonRef.current);
        ownerDocument.addEventListener('scroll', onScroll, true);
        updatePosition();
        return () => {
            observer.disconnect();
            ownerDocument.removeEventListener('scroll', onScroll, true);
        };
    }, [selection, tableElement, updatePosition, view]);

    return (
        <FloatingPopup
            ref={popupRef}
            open
            anchorElement={anchor}
            placement="bottom-start"
            style={{backgroundColor: 'transparent'}}
            floatingStyles={{lineHeight: 'initial', visibility: visible ? undefined : 'hidden'}}
        >
            <DropdownMenu
                open={open}
                onOpenToggle={setOpen}
                renderSwitcher={(switcherProps) => (
                    <Button
                        {...switcherProps}
                        ref={buttonRef}
                        view="raised"
                        size="s"
                        qa="g-md-yfm-table-cell-selection-btn"
                        aria-label={i18n('cells.actions')}
                        aria-haspopup="menu"
                        aria-expanded={open}
                    >
                        <Icon data={EllipsisVertical} />
                    </Button>
                )}
                popupProps={{
                    zIndex: 1010,
                    placement: ['bottom-end', 'bottom-start', 'top-end', 'top-start'],
                    returnFocus: false,
                    onOpenChange: (isOpen, event, reason) => {
                        if (!isOpen && reason === 'escape-key') {
                            event?.preventDefault();
                            event?.stopPropagation();
                            view.focus();
                        }
                    },
                }}
            >
                <Menu qa="g-md-yfm-table-cell-selection-menu">
                    <Menu.Group>
                        <CellBgMenuItem
                            currentCellBg={currentCellBg}
                            onCellBgChange={(color) => {
                                onCellBgChange(color);
                                setOpen(false);
                            }}
                        />
                        {onAlignmentChange && (
                            <CellAlignmentMenuItems
                                getAlignment={getAlignment}
                                onAlignmentChange={(change) => {
                                    onAlignmentChange(change);
                                    setOpen(false);
                                }}
                            />
                        )}
                    </Menu.Group>
                    <Menu.Group>
                        {onMergeCellsClick && (
                            <DropdownMenu.Item
                                qa="g-md-yfm-table-action-merge-cells"
                                iconStart={<Icon data={ChevronsCollapseFromLines} />}
                                text={i18n('cells.merge')}
                                action={onMergeCellsClick}
                            />
                        )}
                        {onSplitCellsClick && (
                            <DropdownMenu.Item
                                qa="g-md-yfm-table-action-split-cells"
                                iconStart={<Icon data={ChevronsExpandToLines} />}
                                text={i18n('cells.split')}
                                action={onSplitCellsClick}
                            />
                        )}
                        <InsertMenuItem type="row" position="before" onClick={onInsertRow} />
                        <InsertMenuItem type="column" position="before" onClick={onInsertColumn} />
                        <InsertMenuItem type="row" position="after" onClick={onInsertRow} />
                        <InsertMenuItem type="column" position="after" onClick={onInsertColumn} />
                        <ClearMenuItem
                            multiple={selection.ranges.length > 1}
                            onClick={onClearCellsClick}
                        />
                    </Menu.Group>
                    <Menu.Group>
                        {onRemoveRowsClick && (
                            <RemoveMenuItem
                                type="row"
                                multiple={selection.rect.bottom - selection.rect.top > 1}
                                onClick={onRemoveRowsClick}
                            />
                        )}
                        {onRemoveColumnsClick && (
                            <RemoveMenuItem
                                type="column"
                                multiple={selection.rect.right - selection.rect.left > 1}
                                onClick={onRemoveColumnsClick}
                            />
                        )}
                        {onRemoveTableClick && (
                            <RemoveMenuItem type="table" onClick={onRemoveTableClick} />
                        )}
                    </Menu.Group>
                </Menu>
            </DropdownMenu>
        </FloatingPopup>
    );
}

function getSelectionCorners(view: EditorView, table: Element): Element[] {
    const {selection} = view.state;
    if (
        view.isDestroyed ||
        !(selection instanceof TableCellSelection) ||
        view.nodeDOM(selection.tablePos) !== table
    )
        return [];
    const {geometry, rect, tablePos} = selection;
    const first = geometry.cellAt(rect.top, rect.left);
    const last = geometry.cellAt(rect.bottom - 1, rect.right - 1);
    if (!first || !last) return [];
    const corners = first === last ? [first] : [first, last];
    return corners
        .map((cell) => view.nodeDOM(tablePos + cell.offset))
        .filter((element) => element instanceof Element);
}

function getAncestors(element: Element): Element[] {
    const result = [];
    for (let current: Element | null = element; current; current = current.parentElement) {
        result.push(current);
    }
    return result;
}

function getClippingRects(table: Element, editor: Element, ownerWindow: Window): SelectionRect[] {
    const clips: SelectionRect[] = [
        {left: 0, top: 0, right: ownerWindow.innerWidth, bottom: ownerWindow.innerHeight},
        editor.getBoundingClientRect(),
    ];
    for (const element of getAncestors(table)) {
        const style = ownerWindow.getComputedStyle(element);
        const clipX = /auto|scroll|hidden|clip/.test(style.overflowX);
        const clipY = /auto|scroll|hidden|clip/.test(style.overflowY);
        if (!clipX && !clipY) continue;
        const rect = element.getBoundingClientRect();
        clips.push({
            left: clipX ? rect.left : -Infinity,
            right: clipX ? rect.right : Infinity,
            top: clipY ? rect.top : -Infinity,
            bottom: clipY ? rect.bottom : Infinity,
        });
    }
    return clips;
}
