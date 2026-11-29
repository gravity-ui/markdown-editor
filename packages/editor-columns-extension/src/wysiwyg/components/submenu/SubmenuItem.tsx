import {type ReactNode, useEffect, useRef, useState} from 'react';

import {ChevronRight} from '@gravity-ui/icons';
import {Icon, type IconData, Menu, Popup} from '@gravity-ui/uikit';

const CLOSE_DELAY = 120;

type SubmenuItemProps = {
    icon: IconData;
    text: string;
    qa?: string;
    children: ReactNode;
};

export function SubmenuItem({icon, text, qa, children}: SubmenuItemProps) {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const [open, setOpen] = useState(false);
    const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    const cancelClose = () => clearTimeout(closeTimer.current);
    const handleOpen = () => {
        cancelClose();
        setOpen(true);
    };
    const handleClose = () => {
        cancelClose();
        closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY);
    };
    const itemProps = {
        onMouseEnter: handleOpen,
        onMouseLeave: handleClose,
        'aria-haspopup': true,
        'aria-expanded': open,
    };

    useEffect(() => cancelClose, []);

    return (
        <>
            <Menu.Item
                ref={setAnchor}
                qa={qa}
                iconStart={<Icon data={icon} />}
                iconEnd={<Icon data={ChevronRight} />}
                onClick={handleOpen}
                extraProps={itemProps}
            >
                {text}
            </Menu.Item>
            <Popup open={open} anchorElement={anchor} placement="right-start">
                <div onMouseEnter={handleOpen} onMouseLeave={handleClose}>
                    {children}
                </div>
            </Popup>
        </>
    );
}
