import {useEffect, useMemo} from 'react';

import {ChevronDown} from '@gravity-ui/icons';
import {
    ActionTooltip,
    Button,
    Icon,
    type IconProps,
    Popup,
    type PopupProps,
    type QAProps,
    useMobile,
} from '@gravity-ui/uikit';
// TODO: migrate to Menu from '@gravity-ui/uikit'
import {Menu} from '@gravity-ui/uikit/legacy';

import {LAYOUT} from 'src/common/layout';
import {useTargetZIndex} from 'src/common/react-utils/useTargetZIndex';
import {useToolbarContext} from 'src/common/toolbar';
import {ToolbarTooltipDelay} from 'src/common/toolbar/const';
import type {ToolbarActionAttrs} from 'src/common/toolbar/context';
import type {ToolbarIconData} from 'src/common/toolbar/types';
import type {Action} from 'src/wysiwyg/core';

import {useBooleanState, useElementState} from '../../react-utils/hooks';
import {type ClassNameProps, cn} from '../../utils/classname';

import './ToolbarButtonWithPopupMenu.scss';
const b = cn('toolbar-button-with-popup-menu');

export type MenuItem = {
    id: string;
    action: Action;
    actionId?: string;
    actionAttrs?: ToolbarActionAttrs;
    icon: IconProps['data'];
    text: string;
    iconSize?: IconProps['size'];
    iconClassname?: string;
    group?: string;
    ignoreActive?: boolean;
};

export type ToolbarButtonWithPopupMenuProps = ClassNameProps &
    QAProps &
    Pick<PopupProps, 'disablePortal'> & {
        icon: ToolbarIconData;
        iconClassName?: string;
        chevronIconClassName?: string;
        title: string | (() => string);
        menuItems: MenuItem[];
        /** @default 'classic' */
        _selectionType?: 'classic' | 'light';
        qaMenu?: string;
    };

export const ToolbarButtonWithPopupMenu: React.FC<ToolbarButtonWithPopupMenuProps> = ({
    disablePortal,
    className,
    icon,
    iconClassName,
    chevronIconClassName,
    title,
    menuItems,
    _selectionType,
    qa,
    qaMenu,
    ...props
}) => {
    const mobile = useMobile();
    const {focus, onAction} = useToolbarContext();
    const [anchorElement, setAnchorElement] = useElementState();
    const [open, , hide, toggleOpen] = useBooleanState(false);
    const zIndex = useTargetZIndex(LAYOUT.STICKY_TOOLBAR);
    const groups = useMemo(() => {
        const groupsByLabel: Record<string, MenuItem[]> = Object.create(null);
        for (const item of menuItems) {
            const label = item.group || '';
            (groupsByLabel[label] ??= []).push(item);
        }
        return groupsByLabel;
    }, [menuItems]);

    const someActive = menuItems.some(
        (item) => !item.ignoreActive && item.action.isActive() === true,
    );
    const everyDisabled = menuItems.every((item) => item.action.isEnable() === false);

    const popupOpen = everyDisabled ? false : open;
    const shouldForceHide = open && !popupOpen;
    useEffect(() => {
        if (shouldForceHide) {
            hide();
        }
    }, [hide, shouldForceHide]);

    const [btnView, btnSelected] =
        _selectionType === 'light'
            ? ([
                  popupOpen ? 'normal' : someActive ? 'flat-action' : 'flat',
                  popupOpen && someActive,
              ] as const)
            : ([someActive || popupOpen ? 'normal' : 'flat', someActive] as const);

    const textTitle = typeof title === 'function' ? title() : title;

    return (
        <>
            <ActionTooltip
                disabled={mobile || popupOpen}
                openDelay={ToolbarTooltipDelay.Open}
                closeDelay={ToolbarTooltipDelay.Close}
                title={textTitle}
            >
                <Button
                    size="m"
                    ref={setAnchorElement}
                    view={btnView}
                    selected={btnSelected}
                    disabled={everyDisabled}
                    className={b(null, [className])}
                    onClick={toggleOpen}
                    aria-label={textTitle}
                    qa={qa}
                    {...props}
                >
                    <Icon data={icon.data} size={icon.size} className={iconClassName} />
                    {''}
                    <Icon data={ChevronDown} className={chevronIconClassName} />
                </Button>
            </ActionTooltip>
            <Popup
                open={popupOpen}
                disablePortal={disablePortal}
                anchorElement={anchorElement}
                onOpenChange={(open) => {
                    if (!open) hide();
                }}
                zIndex={typeof zIndex === 'number' ? zIndex : undefined}
            >
                <Menu size="l" qa={qaMenu} data-toolbar-menu-for={textTitle}>
                    {Object.entries(groups).map(([label, items], key) => {
                        return (
                            <Menu.Group label={label} key={key} className={b('menu-group')}>
                                {items.map(
                                    ({
                                        id,
                                        icon: itemIcon,
                                        iconSize = 16,
                                        action,
                                        text,
                                        iconClassname,
                                        actionId,
                                        actionAttrs,
                                    }) => (
                                        <Menu.Item
                                            key={id}
                                            iconStart={
                                                <Icon
                                                    data={itemIcon}
                                                    size={iconSize}
                                                    className={iconClassname}
                                                />
                                            }
                                            active={action.isActive()}
                                            disabled={!action.isEnable()}
                                            onClick={() => {
                                                hide();
                                                focus();
                                                action.run();
                                                onAction(actionId ?? id, actionAttrs);
                                            }}
                                            extraProps={{'aria-label': text}}
                                        >
                                            {text}
                                        </Menu.Item>
                                    ),
                                )}
                            </Menu.Group>
                        );
                    })}
                </Menu>
            </Popup>
        </>
    );
};
