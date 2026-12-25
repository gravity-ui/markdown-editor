import {useState} from 'react';

import {Ellipsis as DotsColumn, GripHorizontal as GripColumn} from '@gravity-ui/icons';
import {Button, type ButtonButtonProps, Flex, Icon, useDirection} from '@gravity-ui/uikit';
// TODO: migrate to Menu from '@gravity-ui/uikit'
import {DropdownMenu, type DropdownMenuProps} from '@gravity-ui/uikit/legacy';

import {useBooleanState} from 'src/common/react-utils/hooks';

import {FloatingPopup, type FloatingPopupProps, type ReferenceType} from '../FloatingPopup';

const popupOffset: FloatingPopupProps['offset'] = {
    mainAxis: -9.5,
};

export type FloatingMenuProps = {
    dirtype: 'row' | 'column';
    canDrag: boolean;
    anchorElement: ReferenceType;
    dropdownItems?: DropdownMenuProps<unknown>['items'];
    children?: React.ReactNode;
    switcherMouseProps?: Pick<
        ButtonButtonProps,
        'onMouseDown' | 'onMouseMove' | 'onMouseUp' | 'onMouseLeave'
    >;
    onOpenToggle: NonNullable<DropdownMenuProps<unknown>['onOpenToggle']>;
};

export const FloatingMenu: React.FC<FloatingMenuProps> = function YfmTableFloatingMenu(props) {
    const {
        dirtype,
        canDrag,
        anchorElement,
        dropdownItems,
        children,
        switcherMouseProps,
        onOpenToggle,
    } = props;

    const direction = useDirection();
    const [isMenuOpened, setMenuOpened] = useState(false);
    const [isHovered, setHovered, unsetHovered] = useBooleanState(false);

    const showActionView = isMenuOpened || isHovered;
    const isRowType = dirtype === 'row';
    const rowPlacement = direction === 'rtl' ? 'right' : 'left';
    const rowMenuPlacement = direction === 'rtl' ? 'left-start' : 'right-start';

    return (
        <FloatingPopup
            open
            offset={popupOffset}
            anchorElement={anchorElement}
            placement={isRowType ? rowPlacement : 'top'}
            floatingStyles={{
                lineHeight: 'initial',
            }}
            style={{
                backgroundColor: 'transparent',
            }}
        >
            <DropdownMenu
                onOpenToggle={(...args) => {
                    setMenuOpened(...args);
                    onOpenToggle(...args);
                }}
                renderSwitcher={(switcherProps) => (
                    <Flex
                        alignItems="center"
                        justifyContent="center"
                        width="20px" // xs button
                        height="20px" // xs button
                        style={{
                            borderRadius: 'var(--g-border-radius-xs)',
                            backgroundColor: showActionView
                                ? 'var(--g-color-base-background)'
                                : undefined,
                        }}
                        onMouseEnter={setHovered}
                        onMouseLeave={unsetHovered}
                    >
                        <Button
                            style={{
                                cursor: canDrag ? 'grab' : undefined,
                                transform: isRowType ? 'rotate(90deg)' : undefined,
                                '--g-button-height': showActionView ? undefined : '5px',
                                '--_--background-color': showActionView
                                    ? undefined
                                    : 'var(--g-color-base-background)',
                            }}
                            view={isMenuOpened ? 'outlined-action' : 'outlined'}
                            pin={showActionView ? 'round-round' : 'circle-circle'}
                            size="xs"
                            qa={isRowType ? 'g-md-yfm-table-row-btn' : 'g-md-yfm-table-column-btn'}
                            {...switcherProps}
                            {...switcherMouseProps}
                        >
                            {showActionView ? (
                                <Icon data={canDrag ? GripColumn : DotsColumn} />
                            ) : (
                                String.fromCharCode(8194) // en space
                            )}
                        </Button>
                    </Flex>
                )}
                popupProps={{
                    zIndex: 1010,
                    placement: isRowType ? rowMenuPlacement : 'bottom-start',
                }}
                menuProps={{qa: `g-md-yfm-table-${dirtype}-menu`}}
                items={dropdownItems}
            >
                {children}
            </DropdownMenu>
        </FloatingPopup>
    );
};
