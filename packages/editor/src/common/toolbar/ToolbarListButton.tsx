import {Fragment, useEffect, useState} from 'react';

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
import type {ToolbarOptions} from './Toolbar';
import {ToolbarButtonView} from './ToolbarButton';
import {useToolbarContext} from './context';
import {useActionsState} from './hooks';
import {ToolbarLabels, renderToolbarLabel} from './labels';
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
    const {t} = i18n.useTranslation();
    const {focus, onAction} = useToolbarContext();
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

    function renderMenuItem(item: ToolbarItemData<E>, idx: number) {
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

        return (
            <ToolbarLabels key={id} item={item}>
                {({title: titleText, hint: hintText, hintWhenDisabled}) => {
                    const hideHintWhenDisabled = hintWhenDisabled === false || !disabled;
                    const hintWhenDisabledText =
                        typeof hintWhenDisabled === 'string'
                            ? hintWhenDisabled
                            : t('toolbar_action_disabled');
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
                                            <Icon data={itemIcon.data} size={itemIcon.size ?? 16} />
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
                }}
            </ToolbarLabels>
        );
    }

    return renderToolbarLabel(title, (titleText) => (
        <>
            <ToolbarButtonView
                qa={qa}
                ref={setAnchorElement}
                active={someActive}
                enabled={!everyDisabled}
                title={titleText}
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
                    {data.map(renderMenuItem)}
                </Menu>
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
    ));
}

function isPopupItem<E>(item: ToolbarItemData<E>): item is ToolbarButtonPopupData<E> {
    return Boolean((item as ToolbarButtonPopupData<E>).renderPopup);
}
