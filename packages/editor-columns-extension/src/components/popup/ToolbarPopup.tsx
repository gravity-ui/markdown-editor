import type {ReactNode} from 'react';

import {Popup} from '@gravity-ui/uikit';

import {closeUnlessAnchor} from '../../utils/popup';

type ToolbarPopupProps = {
    anchor: HTMLElement | null;
    onClose: () => void;
    children: ReactNode;
};

export function ToolbarPopup({anchor, onClose, children}: ToolbarPopupProps) {
    const handleOpenChange = closeUnlessAnchor(anchor, onClose);
    return (
        <Popup
            open
            anchorElement={anchor}
            placement={['bottom-start', 'top-start']}
            onOpenChange={handleOpenChange}
        >
            {children}
        </Popup>
    );
}
