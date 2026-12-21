import {useEffect, useState} from 'react';

import {type VirtualElement, autoUpdate, computePosition, offset} from '@floating-ui/react';
import {Portal} from '@gravity-ui/uikit';

import {useElementState} from 'src/common/react-utils/hooks';

const thickness = 2;

export type InsertCursorProps = {
    anchor: VirtualElement;
    type: 'row' | 'column';
};

export const InsertCursor: React.FC<InsertCursorProps> = function YfmTableInsertCursor({
    type,
    anchor,
}) {
    const [floatingEl, setFloatingEl] = useElementState();
    const [floatingStyles, setFloatingStyles] = useState({top: -9999, left: -9999});
    const dimension = type === 'row' ? 'width' : 'height';
    const [length, setLength] = useState(() => anchor.getBoundingClientRect()[dimension]);

    useEffect(() => {
        if (!floatingEl) return undefined;

        const update = () => {
            setLength(anchor.getBoundingClientRect()[dimension]);
            computePosition(anchor, floatingEl, {
                placement: type === 'row' ? 'bottom-start' : 'right-start',
                middleware: [offset(-thickness / 2)],
            }).then(({x, y}) => setFloatingStyles({left: x, top: y}));
        };

        // Watch the body so autoUpdate also tracks scroll events on the table.
        const tbody =
            type === 'column' ? anchor.contextElement?.querySelector(':scope > tbody') : null;
        return autoUpdate(tbody ?? anchor, floatingEl, update);
    }, [anchor, floatingEl, type, dimension]);

    return (
        <Portal>
            <div
                ref={setFloatingEl}
                data-qa="g-md-yfm-table-insert-cursor"
                style={{
                    position: 'absolute',
                    zIndex: 1005,
                    width: type === 'row' ? length : thickness,
                    height: type === 'row' ? thickness : length,
                    pointerEvents: 'auto',
                    outline: 'none',
                    backgroundColor: 'var(--g-color-line-brand)',
                    ...floatingStyles,
                }}
            />
        </Portal>
    );
};
