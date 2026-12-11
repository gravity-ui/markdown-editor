import {Fragment, useEffect, useState} from 'react';

import {ChevronDown} from '@gravity-ui/icons';
import {HelpMark, Hotkey, Icon, Popover, Popup} from '@gravity-ui/uikit';
// TODO: migrate to Menu from '@gravity-ui/uikit'
import {Menu} from '@gravity-ui/uikit/legacy';
import isFunction from 'es-toolkit/compat/isFunction';

import {LAYOUT} from 'src/common/layout';
import {useTargetZIndex} from 'src/common/react-utils/useTargetZIndex';
import {i18n} from 'src/i18n/common';

import {useBooleanState, useElementState} from '../react-utils/hooks';
import {cn} from '../utils/classname';

import {PreviewTooltip} from './PreviewTooltip';
import {ToolbarButtonView} from './ToolbarButton';
import {useActionsState} from './hooks';
import type {
    ToolbarBaseProps,
    ToolbarButtonPopupData,
    ToolbarItemData,
    ToolbarListButtonData,
} from './types';

import './ToolbarListButton.scss';

const b = cn('toolbar-list-button');

export type {ToolbarListButtonData};

export type ToolbarListButtonProps<E> = ToolbarBaseProps<E> &
    ToolbarListButtonData<E> & {
        qaMenu?: string;
        qaActionDisabledPopover?: string;
    };

export function ToolbarListButton<E>({
    className,
    editor,
    focus,
    onClick,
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
    const [anchorElement, setAnchorElement] = useElementState();
    const [open, , hide, toggleOpen] = useBooleanState(false);
    const [popupItem, setPopupItem] = useState<ToolbarButtonPopupData<E>>();
    const zIndex = useTargetZIndex(LAYOUT.STICKY_TOOLBAR);

    const actionsState = useActionsState(editor, data);

    const everyDisabled = alwaysActive ? false : actionsState.every((item) => !item.enabled);
    const popupOpen = everyDisabled ? false : open;
    const shouldForceHide = open && !popupOpen;

    useEffect(() => {
        if (shouldForceHide) {
            hide();
        }
    }, [hide, shouldForceHide]);

    if (data.length === 0) return null;

    const activeItem = data.find(
        (item, idx) => actionsState[idx].active && !item.doNotActivateList,
    );
    const someActive = alwaysActive ? false : Boolean(activeItem);

    if (replaceActiveIcon && someActive && activeItem) {
        icon = activeItem.icon;
    }

    const buttonContent = [<Icon key={1} data={icon.data} size={icon.size ?? 16} />];
    if (withArrow) {
        buttonContent.push(<Fragment key={2}>{''}</Fragment>);
        buttonContent.push(<Icon key={3} data={ChevronDown} size={16} />);
    }
    const titleText: string = isFunction(title) ? title() : title;

    return (
        <>
            <ToolbarButtonView
                qa={qa}
                ref={setAnchorElement}
                active={someActive}
                enabled={!everyDisabled}
                title={title}
                className={b({arrow: withArrow}, [className])}
                onClick={() => {
                    if (popupItem) setPopupItem(undefined);
                    else toggleOpen();
                }}
                disableTooltip={disableTooltip || popupOpen}
            >
                {buttonContent}
            </ToolbarButtonView>
            <Popup
                anchorElement={anchorElement}
                open={popupOpen}
                onOpenChange={hide}
                zIndex={typeof zIndex === 'number' ? zIndex : undefined}
            >
                <Menu size="l" className={b('menu')} qa={qaMenu} data-toolbar-menu-for={titleText}>
                    {data
                        .map((data, idx) => {
                            const {id, title, icon, hotkey, exec, hint, hintWhenDisabled, preview} =
                                data;

                            const titleText = isFunction(title) ? title() : title;
                            const hintText = isFunction(hint) ? hint() : hint;

                            const actionState = actionsState[idx];
                            const disabled = !actionState.enabled;

                            const hideHintWhenDisabled = hintWhenDisabled === false || !disabled;
                            const hintWhenDisabledText =
                                typeof hintWhenDisabled === 'string'
                                    ? hintWhenDisabled
                                    : typeof hintWhenDisabled === 'function'
                                      ? hintWhenDisabled()
                                      : i18n('toolbar_action_disabled');

                            const handleClick = () => {
                                hide();

                                if (isPopupItem(data)) {
                                    setPopupItem(data);
                                } else {
                                    setPopupItem(undefined);
                                    focus();
                                    exec(editor);
                                    onClick?.(id);
                                }
                            };

                            return (
                                <Popover
                                    className={b('action-disabled-popover')}
                                    content={
                                        <div className={b('action-disabled-tooltip')}>
                                            {hintWhenDisabledText}
                                        </div>
                                    }
                                    placement="left"
                                    modal={false}
                                    disabled={hideHintWhenDisabled}
                                    qa={qaActionDisabledPopover}
                                    key={id}
                                >
                                    {(props, ref) => (
                                        <PreviewTooltip preview={preview} disabled={disablePreview}>
                                            <Menu.Item
                                                key={id}
                                                ref={ref}
                                                active={actionState.active}
                                                disabled={disabled}
                                                onClick={handleClick}
                                                iconStart={
                                                    <Icon data={icon.data} size={icon.size ?? 16} />
                                                }
                                                extraProps={{
                                                    ...(hideHintWhenDisabled ? {} : props),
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
                                                                    popoverProps={{modal: false}}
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
                        })
                        .filter(Boolean)}
                </Menu>
            </Popup>
            {popupItem
                ? popupItem.renderPopup({
                      ...popupItem,
                      editor,
                      focus,
                      onClick,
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
