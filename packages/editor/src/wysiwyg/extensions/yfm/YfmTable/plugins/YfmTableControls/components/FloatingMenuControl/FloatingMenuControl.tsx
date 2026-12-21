import {useMemo} from 'react';

import type {ClientRectObject, VirtualElement} from '@floating-ui/react';
import {CopyPlus as DuplicateIcon, LayoutHeader as HeaderRowIcon} from '@gravity-ui/icons';
import {Flex, Icon, Switch, useDirection} from '@gravity-ui/uikit';
// TODO: migrate to Menu from '@gravity-ui/uikit'
import {DropdownMenu, Menu} from '@gravity-ui/uikit/legacy';

import {i18n} from 'src/i18n/yfm-table';

import type {DnDControlHandler} from '../../dnd/dnd';
import {type CellAlignmentControlProps, CellAlignmentMenuItems} from '../CellAlignmentMenuItems';
import {CellBgMenuItem} from '../CellBgMenuItem';
import {FloatingMenu, type FloatingMenuProps} from '../FloatingMenu/FloatingMenu';
import {ClearMenuItem, InsertMenuItem, RemoveMenuItem} from '../TableMenuItems';

type ControlType = FloatingMenuProps['dirtype'];

export type FloatingMenuControlProps = CellAlignmentControlProps & {
    cellElement: Element;
    tableElement: Element;
    multiple: boolean;
    type: ControlType;
    dndHandler?: DnDControlHandler;
    onMenuOpenToggle: FloatingMenuProps['onOpenToggle'];
    onDuplicateRangeClick?: () => void;
    onClearCellsClick: () => void;
    onInsertBeforeClick: () => void;
    onInsertAfterClick: () => void;
    onRemoveRangeClick: () => void;
    onRemoveTableClick: () => void;
    isRowHeader?: boolean;
    onRowHeaderChange?: (value: boolean) => void;
    currentCellBg?: string | null;
    onCellBgChange: (color: string | null) => void;
};

export const FloatingMenuControl: React.FC<FloatingMenuControlProps> =
    function YfmTableFloatingMenuControl({
        type,
        multiple,
        dndHandler,
        cellElement,
        tableElement,
        onMenuOpenToggle,
        onDuplicateRangeClick,
        onClearCellsClick,
        onInsertBeforeClick,
        onInsertAfterClick,
        onRemoveRangeClick,
        onRemoveTableClick,
        isRowHeader = false,
        onRowHeaderChange,
        currentCellBg,
        onCellBgChange,
        getAlignment,
        onAlignmentChange,
    }) {
        const direction = useDirection();
        const dropdownContent = (
            <Menu qa={`g-md-yfm-table-${type}-menu`}>
                <Menu.Group>
                    {onRowHeaderChange && (
                        <DropdownMenu.Item
                            qa="g-md-yfm-table-row-header-toggle"
                            iconStart={<Icon data={HeaderRowIcon} />}
                            text={
                                <Flex
                                    gap="spacing-4"
                                    alignItems="center"
                                    justifyContent="space-between"
                                >
                                    {i18n(`row.header${multiple ? '.multiple' : ''}`)}
                                    <Switch
                                        size="m"
                                        checked={isRowHeader}
                                        // pointerEvents:none prevents the Switch's label from generating
                                        // a synthetic click on its <input>, which would trigger action twice
                                        style={{pointerEvents: 'none'}}
                                    />
                                </Flex>
                            }
                            action={() => onRowHeaderChange(!isRowHeader)}
                        />
                    )}
                    <CellBgMenuItem currentCellBg={currentCellBg} onCellBgChange={onCellBgChange} />
                    {onAlignmentChange && (
                        <CellAlignmentMenuItems
                            getAlignment={getAlignment}
                            onAlignmentChange={onAlignmentChange}
                        />
                    )}
                </Menu.Group>

                <Menu.Group>
                    <InsertMenuItem type={type} position="before" onClick={onInsertBeforeClick} />
                    <InsertMenuItem type={type} position="after" onClick={onInsertAfterClick} />
                    {onDuplicateRangeClick && (
                        <DropdownMenu.Item
                            qa={`g-md-yfm-table-action-duplicate-${type}`}
                            iconStart={<Icon data={DuplicateIcon} />}
                            text={i18n('range.duplicate')}
                            action={onDuplicateRangeClick}
                        />
                    )}
                    <ClearMenuItem onClick={onClearCellsClick} />
                </Menu.Group>

                <Menu.Group>
                    <RemoveMenuItem type={type} multiple={multiple} onClick={onRemoveRangeClick} />
                    <RemoveMenuItem type="table" onClick={onRemoveTableClick} />
                </Menu.Group>
            </Menu>
        );

        const anchor = useMemo(
            () => getVirtualAnchor(type, tableElement, cellElement),
            [type, tableElement, cellElement],
        );

        return (
            <FloatingMenu
                dirtype={type}
                canDrag={dndHandler ? dndHandler.canDrag() : false}
                onOpenToggle={onMenuOpenToggle}
                anchorElement={anchor}
                switcherMouseProps={
                    dndHandler
                        ? {
                              onMouseLeave: dndHandler.control_handleMouseLeave,
                              onMouseDown: dndHandler.control_handleMouseDown,
                              onMouseMove: (event) =>
                                  dndHandler.control_handleMouseMove(event, direction),
                              onMouseUp: dndHandler.control_handleMouseUp,
                          }
                        : undefined
                }
            >
                {dropdownContent}
            </FloatingMenu>
        );
    };

function getVirtualAnchor(
    type: ControlType,
    tableElem: Element,
    cellElem: Element,
): VirtualElement {
    if (type === 'row') {
        return {
            contextElement: cellElem,
            getBoundingClientRect() {
                const cellRect = cellElem.getBoundingClientRect();
                const tableRect: ClientRectObject = tableElem.getBoundingClientRect().toJSON();

                {
                    // fix table rect
                    tableRect.x += 1;
                    tableRect.width -= 2;
                    tableRect.left += 1;
                    tableRect.right -= 1;
                }

                return {
                    // from table
                    x: tableRect.x,
                    width: tableRect.width,
                    left: tableRect.left,
                    right: tableRect.right,
                    // from cell
                    y: cellRect.y,
                    height: cellRect.height,
                    top: cellRect.top,
                    bottom: cellRect.top,
                };
            },
        };
    }

    if (type === 'column') {
        return {
            contextElement: cellElem,
            getBoundingClientRect() {
                const cellRect: ClientRectObject = cellElem.getBoundingClientRect().toJSON();
                const tableRect = tableElem.getBoundingClientRect();

                const EDGE_OFFSET = 16;

                const cellMiddle = cellRect.x + cellRect.width / 2;

                // left border of table
                if (cellMiddle - EDGE_OFFSET <= tableRect.left) {
                    const visible = cellRect.right - tableRect.left;
                    cellRect.width = (visible - EDGE_OFFSET) * 2;
                    cellRect.left = cellRect.right - cellRect.width;
                    cellRect.x = cellRect.left;
                }

                // right border of table
                if (cellMiddle + EDGE_OFFSET >= tableRect.right) {
                    const visible = tableRect.right - cellRect.left;
                    cellRect.width = (visible - EDGE_OFFSET) * 2;
                    cellRect.right = cellRect.left + cellRect.width;
                }

                return cellRect;
            },
        };
    }

    throw new Error(`Unknown control type: ${type}`);
}
