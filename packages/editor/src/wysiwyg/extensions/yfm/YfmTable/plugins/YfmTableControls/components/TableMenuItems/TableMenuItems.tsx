import {useCallback, useEffect, useState} from 'react';

import {safePolygon, useFloatingRootContext, useFloatingTree, useHover} from '@floating-ui/react';
import {
    ArrowShapeRightFromLine as AddColumnAfterIcon,
    ArrowShapeLeftFromLine as AddColumnBeforeIcon,
    ArrowShapeDownFromLine as AddRowAfterIcon,
    ArrowShapeUpFromLine as AddRowBeforeIcon,
    ChevronLeft,
    ChevronRight,
    BroomMotion as ClearCellsIcon,
    TrashBin as RemoveIcon,
} from '@gravity-ui/icons';
import {Icon, Popup, useDirection} from '@gravity-ui/uikit';
import {DropdownMenu, Menu} from '@gravity-ui/uikit/legacy';

import {i18n} from 'src/i18n/yfm-table';

type Axis = 'row' | 'column';
type SubmenuItemProps = {
    qa: string;
    text: string;
    iconStart: React.ReactNode;
    popupRole?: 'dialog' | 'menu';
    children: React.ReactNode;
};
type InsertMenuItemProps = {
    type: Axis;
    position: 'before' | 'after';
    onClick: (position: 'before' | 'after') => void;
};
type ClearMenuItemProps = {
    multiple?: boolean;
    onClick: () => void;
};
type RemoveMenuItemProps = {
    type: Axis | 'table';
    multiple?: boolean;
    onClick: () => void;
};

const SUBMENU_OPEN = 'yfm-table-submenu-open';
const insertIcons = {
    row: {before: AddRowBeforeIcon, after: AddRowAfterIcon},
    column: {before: AddColumnBeforeIcon, after: AddColumnAfterIcon},
    columnRtl: {before: AddColumnAfterIcon, after: AddColumnBeforeIcon},
} as const;

export function SubmenuItem({qa, text, iconStart, popupRole = 'menu', children}: SubmenuItemProps) {
    const direction = useDirection();
    const rtl = direction === 'rtl';
    const tree = useFloatingTree();
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const [floating, setFloating] = useState<HTMLDivElement | null>(null);
    const [openedBy, setOpenedBy] = useState<'keyboard' | 'pointer'>();
    const keyboard = openedBy === 'keyboard';
    const setItemRef = useCallback((item: HTMLElement | null) => {
        setAnchor(item?.querySelector<HTMLElement>('[role="menuitem"]') ?? null);
    }, []);
    const context = useFloatingRootContext({
        open: Boolean(openedBy),
        elements: {reference: anchor, floating},
        onOpenChange(isOpen, event, reason) {
            // A delayed mouse event can arrive after Enter.
            if (keyboard && (reason === 'hover' || reason === 'safe-polygon')) return;
            if (!isOpen) {
                setOpenedBy(undefined);
                return;
            }
            setOpenedBy(event?.type === 'keydown' ? 'keyboard' : 'pointer');
            if (anchor) tree?.events.emit(SUBMENU_OPEN, anchor);
        },
    });
    const {open, onOpenChange} = context;
    const hover = useHover(context, {
        enabled: !keyboard,
        restMs: 100,
        delay: {close: 120},
        handleClose: safePolygon(),
    });

    useEffect(() => {
        if (!tree) return undefined;
        function onSiblingOpen(trigger: HTMLElement) {
            if (trigger === anchor) return;
            // Also cancel a pending hover before it takes focus.
            onOpenChange(false);
            if (keyboard) trigger.focus({preventScroll: true});
        }
        tree.events.on(SUBMENU_OPEN, onSiblingOpen);
        return () => tree.events.off(SUBMENU_OPEN, onSiblingOpen);
    }, [tree, anchor, keyboard, onOpenChange]);

    function onTriggerClick(event: React.SyntheticEvent<HTMLElement>) {
        const keyDown = event.type === 'keydown';
        // Passing a click event prevents useHover from closing the submenu on mouse leave.
        onOpenChange(true, keyDown ? event.nativeEvent : undefined);
        if (keyboard && keyDown) {
            floating
                ?.querySelector<HTMLElement>('button:enabled, [role="menuitemradio"]')
                ?.focus({preventScroll: true});
        }
    }

    function onTriggerKeyDown(event: React.KeyboardEvent<HTMLElement>) {
        if (!open) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            onOpenChange(false);
        } else if (event.key === 'Tab' && event.shiftKey) {
            onOpenChange(false);
        }
    }

    return (
        <>
            <Menu.Item
                ref={setItemRef}
                qa={qa}
                iconStart={iconStart}
                iconEnd={<Icon data={rtl ? ChevronLeft : ChevronRight} />}
                onClick={onTriggerClick}
                extraProps={{
                    'aria-haspopup': popupRole,
                    'aria-expanded': open,
                    onKeyDownCapture: onTriggerKeyDown,
                    ...hover.reference,
                }}
            >
                {text}
            </Menu.Item>
            {open && (
                <Popup
                    open
                    floatingContext={context}
                    floatingRef={setFloating}
                    placement={rtl ? 'left-start' : 'right-start'}
                    zIndex={1011}
                    role={popupRole === 'dialog' ? 'dialog' : undefined}
                    aria-label={popupRole === 'dialog' ? text : undefined}
                    initialFocus={keyboard ? 0 : -1}
                >
                    {children}
                </Popup>
            )}
        </>
    );
}

export function InsertMenuItem({type, position, onClick}: InsertMenuItemProps) {
    const direction = useDirection();
    const icons = insertIcons[type === 'column' && direction === 'rtl' ? 'columnRtl' : type];
    return (
        <DropdownMenu.Item
            qa={`g-md-yfm-table-action-add-${type}-${position}`}
            iconStart={<Icon data={icons[position]} />}
            text={i18n(`${type}.add.${position}`)}
            action={() => onClick(position)}
        />
    );
}

export function ClearMenuItem({multiple = true, onClick}: ClearMenuItemProps) {
    return (
        <DropdownMenu.Item
            qa="g-md-yfm-table-action-clear-cells"
            iconStart={<Icon data={ClearCellsIcon} />}
            text={i18n(multiple ? 'cells.clear' : 'cell.clear')}
            action={onClick}
        />
    );
}

export function RemoveMenuItem({type, multiple, onClick}: RemoveMenuItemProps) {
    return (
        <DropdownMenu.Item
            qa={`g-md-yfm-table-action-remove-${type}`}
            theme={type === 'table' ? 'danger' : undefined}
            iconStart={<Icon data={RemoveIcon} />}
            text={
                type === 'table'
                    ? i18n('table.remove')
                    : i18n(`${type}.remove${multiple ? '.multiple' : ''}`)
            }
            action={onClick}
        />
    );
}
