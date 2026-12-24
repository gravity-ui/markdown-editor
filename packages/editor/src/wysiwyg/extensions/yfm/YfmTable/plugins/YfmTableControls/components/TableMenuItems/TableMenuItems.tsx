import {useCallback, useEffect, useRef, useState} from 'react';

import {useFloatingTree} from '@floating-ui/react';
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

const CLOSE_DELAY = 120;
const SUBMENU_OPEN = 'yfm-table-submenu-open';
const insertIcons = {
    row: {before: AddRowBeforeIcon, after: AddRowAfterIcon},
    column: {before: AddColumnBeforeIcon, after: AddColumnAfterIcon},
} as const;

// TODO: Check diagonal mouse movement when migrating to UIKit Menu.
export function SubmenuItem({qa, text, iconStart, popupRole = 'menu', children}: SubmenuItemProps) {
    const rtl = useDirection() === 'rtl';
    const tree = useFloatingTree();
    const [popup, setPopup] = useState<{anchor: HTMLElement; keyboard: boolean}>();
    const contentRef = useRef<HTMLDivElement>(null);
    const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const close = useCallback(() => {
        clearTimeout(closeTimer.current);
        setPopup(undefined);
    }, []);

    useEffect(() => {
        if (!popup) return undefined;
        // A submenu opened by keyboard may never get a mouseleave event.
        const onSiblingOpen = (anchor: HTMLElement) => {
            if (popup.keyboard) anchor.focus({preventScroll: true});
            close();
        };
        tree?.events.on(SUBMENU_OPEN, onSiblingOpen);
        return () => {
            clearTimeout(closeTimer.current);
            tree?.events.off(SUBMENU_OPEN, onSiblingOpen);
        };
    }, [tree, popup, close]);

    function open(event: React.SyntheticEvent<HTMLElement>) {
        cancelClose();
        if (!popup) tree?.events.emit(SUBMENU_OPEN, event.currentTarget);
        if (popup && event.type === 'mouseenter') return;
        if (popup?.keyboard && event.type === 'keydown') {
            contentRef.current
                ?.querySelector<HTMLElement>('button:enabled, [role="menuitemradio"]')
                ?.focus({preventScroll: true});
            return;
        }
        setPopup({anchor: event.currentTarget, keyboard: event.type === 'keydown'});
    }

    function cancelClose() {
        clearTimeout(closeTimer.current);
    }

    function scheduleClose() {
        if (popup?.keyboard) return;
        cancelClose();
        closeTimer.current = setTimeout(close, CLOSE_DELAY);
    }

    function onTriggerKeyDown(event: React.KeyboardEvent<HTMLElement>) {
        if (!popup) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            close();
        } else if (event.key === 'Tab' && event.shiftKey) {
            close();
        }
    }

    return (
        <>
            <Menu.Item
                qa={qa}
                iconStart={iconStart}
                iconEnd={<Icon data={rtl ? ChevronLeft : ChevronRight} />}
                onClick={open}
                extraProps={{
                    'aria-haspopup': popupRole,
                    'aria-expanded': Boolean(popup),
                    onKeyDownCapture: onTriggerKeyDown,
                    onMouseEnter: open,
                    onMouseLeave: scheduleClose,
                }}
            >
                {text}
            </Menu.Item>
            {popup && (
                <Popup
                    open
                    anchorElement={popup.anchor}
                    placement={rtl ? 'left-start' : 'right-start'}
                    zIndex={1011}
                    role={popupRole === 'dialog' ? 'dialog' : undefined}
                    aria-label={popupRole === 'dialog' ? text : undefined}
                    initialFocus={popup.keyboard ? 0 : -1}
                    onOpenChange={(isOpen) => {
                        if (!isOpen) close();
                    }}
                >
                    <div ref={contentRef} onMouseEnter={cancelClose} onMouseLeave={scheduleClose}>
                        {children}
                    </div>
                </Popup>
            )}
        </>
    );
}

export function InsertMenuItem({type, position, onClick}: InsertMenuItemProps) {
    return (
        <DropdownMenu.Item
            qa={`g-md-yfm-table-action-add-${type}-${position}`}
            iconStart={<Icon data={insertIcons[type][position]} />}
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
