import {useEffect, useState} from 'react';

import {ChevronDown} from '@gravity-ui/icons';
import {HelpMark, Hotkey, Icon, Popover, Popup} from '@gravity-ui/uikit';
// TODO: migrate to Menu from '@gravity-ui/uikit'
import {Menu} from '@gravity-ui/uikit/legacy';

import {LAYOUT} from 'src/common/layout';
import {useTargetZIndex} from 'src/common/react-utils/useTargetZIndex';
import {i18n} from 'src/i18n/common';

import {useBooleanState, useElementState} from '../react-utils/hooks';
import {cn} from '../utils/classname';

import {PreviewTooltip} from './PreviewTooltip';
import {ToolbarButtonView} from './ToolbarButton';
import {useToolbarContext} from './context';
import {useActionsState} from './hooks';
import type {ToolbarOptions} from './options';
import type {
    ToolbarBaseProps,
    ToolbarButtonPopupData,
    ToolbarItemData,
    ToolbarListButtonData,
} from './types';
import {getDisabledHint} from './utils';

import './ToolbarListButton.scss';

const b = cn('toolbar-list-button');

export type {ToolbarListButtonData};

export type ToolbarListButtonProps<E> = ToolbarBaseProps<E> &
    ToolbarOptions &
    ToolbarListButtonData<E> & {
        qaMenu?: string;
        qaActionDisabledPopover?: string;
    };

export function ToolbarListButton<E>({
    className,
    editor,
    icon,
    title,
    withArrow,
    data,
    alwaysActive,
    replaceActiveIcon,
    qa,
    qaMenu,
    qaActionDisabledPopover = 'g-md-toolbar-action-disabled-hint',
    disableHotkey,
    disablePreview,
    disableTooltip,
}: ToolbarListButtonProps<E>) {
    const {focus, onAction} = useToolbarContext();
    const [anchorElement, setAnchorElement] = useElementState();
    const [open, , hide, toggleOpen] = useBooleanState(false);
    const [popupItem, setPopupItem] = useState<ToolbarButtonPopupData<E>>();
    const zIndex = useTargetZIndex(LAYOUT.STICKY_TOOLBAR);

    const actionsState = useActionsState(editor, data);

    const everyDisabled = !alwaysActive && actionsState.every((item) => !item.enabled);
    const popupOpen = open && !everyDisabled;
    const shouldForceHide = open && !popupOpen;

    useEffect(() => {
        if (shouldForceHide) {
            hide();
        }
    }, [hide, shouldForceHide]);

    if (data.length === 0) return null;

    const activeItem =
        !alwaysActive &&
        data.find((item, idx) => actionsState[idx].active && !item.doNotActivateList);
    const buttonIcon = replaceActiveIcon && activeItem ? activeItem.icon : icon;

    function renderMenuItem(item: ToolbarItemData<E>, idx: number, defaultDisabledHint: string) {
        const {id, icon: itemIcon, hotkey, exec, preview} = item;
        const actionState = actionsState[idx];
        const disabled = !actionState.enabled;

        const handleClick = () => {
            hide();

            if (isPopupItem(item)) {
                setPopupItem(item);
            } else {
                setPopupItem(undefined);
                focus();
                exec(editor);
                onAction(id);
            }
        };

        const {title: itemTitle, hint, hintWhenDisabled} = item;
        const titleText = typeof itemTitle === 'function' ? itemTitle() : itemTitle;
        const hintText = typeof hint === 'function' ? hint() : hint;
        const disabledHint = getDisabledHint(disabled, hintWhenDisabled, defaultDisabledHint);

        return (
            <Popover
                key={id}
                className={b('action-disabled-popover')}
                content={<div className={b('action-disabled-tooltip')}>{disabledHint}</div>}
                placement="left"
                modal={false}
                disabled={disabledHint === undefined}
                qa={qaActionDisabledPopover}
            >
                {(props, ref) => (
                    <PreviewTooltip preview={preview} disabled={disablePreview}>
                        <Menu.Item
                            ref={ref}
                            active={actionState.active}
                            disabled={disabled}
                            onClick={handleClick}
                            iconStart={<Icon data={itemIcon.data} size={itemIcon.size ?? 16} />}
                            extraProps={{
                                ...(disabledHint !== undefined && props),
                                'aria-label': titleText,
                            }}
                        >
                            <div className={b('item')}>
                                {titleText}
                                {!disableHotkey && (
                                    <div className={b('extra')}>
                                        {hotkey && (
                                            <Hotkey
                                                value={hotkey}
                                                className={b('hotkey', {
                                                    disabled,
                                                })}
                                            />
                                        )}
                                        {hintText && (
                                            <HelpMark
                                                className={b('hint')}
                                                popoverProps={{
                                                    modal: false,
                                                }}
                                            >
                                                {hintText}
                                            </HelpMark>
                                        )}
                                    </div>
                                )}
                            </div>
                        </Menu.Item>
                    </PreviewTooltip>
                )}
            </Popover>
        );
    }

    return (
        <>
            <ToolbarButtonView
                qa={qa}
                ref={setAnchorElement}
                active={Boolean(activeItem)}
                enabled={!everyDisabled}
                title={title}
                className={b({arrow: withArrow}, [className])}
                onClick={() => {
                    if (popupItem) setPopupItem(undefined);
                    else toggleOpen();
                }}
                disableTooltip={disableTooltip || popupOpen}
            >
                <Icon data={buttonIcon.data} size={buttonIcon.size ?? 16} />
                {/* UIKit needs content between the two icons. */}
                {withArrow && ''}
                {withArrow && <Icon data={ChevronDown} size={16} />}
            </ToolbarButtonView>
            <Popup
                anchorElement={anchorElement}
                open={popupOpen}
                onOpenChange={hide}
                zIndex={typeof zIndex === 'number' ? zIndex : undefined}
            >
                <i18n.Translation>
                    {({t}) => {
                        const defaultDisabledHint = t('toolbar_action_disabled');
                        return (
                            <Menu
                                size="l"
                                className={b('menu')}
                                qa={qaMenu}
                                data-toolbar-menu-for={
                                    typeof title === 'function' ? title() : title
                                }
                            >
                                {data.map((item, index) =>
                                    renderMenuItem(item, index, defaultDisabledHint),
                                )}
                            </Menu>
                        );
                    }}
                </i18n.Translation>
            </Popup>
            {popupItem
                ? popupItem.renderPopup({
                      ...popupItem,
                      editor,
                      anchorElement,
                      hide: () => setPopupItem(undefined),
                  })
                : null}
        </>
    );
}

function isPopupItem<E>(item: ToolbarItemData<E>): item is ToolbarButtonPopupData<E> {
    return Boolean((item as ToolbarButtonPopupData<E>).renderPopup);
}
