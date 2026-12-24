import {memo, useCallback, useEffect, useMemo, useRef, useState} from 'react';

import type {VirtualElement} from '@floating-ui/react';
import {useDirection} from '@gravity-ui/uikit';

import {useRafThrottle} from '../../hooks/use-raf-throttle';
import {
    FloatingPlusButton,
    type FloatingPlusButtonProps,
    type FloatingPlusButtonRef,
} from '../FloatingPlusButton';

type ControlType = FloatingPlusButtonProps['type'];

export type FloatingPlusControlProps = {
    type: ControlType;
    index: number;
    cellElem: Element;
    tableElem: HTMLTableElement;
    onClick: (rowIdx: number) => void;
};

export const FloatingPlusControl = memo<FloatingPlusControlProps>(
    function YfmTableRowFloatingPlusControl({type, index, cellElem, tableElem, onClick}) {
        const direction = useDirection();
        const rowSide = direction === 'rtl' ? 'right' : 'left';
        const columnEdge = direction === 'rtl' ? 'left' : 'right';
        const anchor = useMemo<VirtualElement>(
            () => ({
                // The body scrolls with the cells and resizes when any row grows.
                contextElement: type === 'column' ? tableElem.tBodies[0] : tableElem,
                getBoundingClientRect() {
                    const cellRect = cellElem.getBoundingClientRect();
                    const tableRect = tableElem.getBoundingClientRect();

                    // Anchor the button and the preview to the same insertion line.
                    return type === 'row'
                        ? new DOMRect(tableRect.left, cellRect.bottom, tableRect.width, 0)
                        : new DOMRect(cellRect[columnEdge], tableRect.top, 0, tableRect.height);
                },
            }),
            [cellElem, tableElem, type, columnEdge],
        );

        const getVisibility = useCallback(
            () =>
                type === 'row' ||
                isEdgeVisible(cellElem.getBoundingClientRect()[columnEdge], tableElem),
            [type, cellElem, tableElem, columnEdge],
        );
        const [visible, setVisible] = useState(getVisibility);
        const buttonRef = useRef<FloatingPlusButtonRef>(null);

        const updateVisibility = useRafThrottle(() => setVisible(getVisibility()));

        useEffect(() => {
            setVisible(getVisibility());
        }, [getVisibility]);

        useEffect(() => {
            if (type !== 'column') return undefined;

            const observer = new ResizeObserver(() => {
                buttonRef.current?.forceUpdate();
                updateVisibility();
            });
            observer.observe(tableElem);
            tableElem.addEventListener('scroll', updateVisibility);

            return () => {
                observer.unobserve(tableElem);
                tableElem.removeEventListener('scroll', updateVisibility);
            };
        }, [tableElem, updateVisibility, type]);

        return (
            <FloatingPlusButton
                ref={buttonRef}
                anchor={anchor}
                type={type}
                placement={type === 'row' ? rowSide : 'top'}
                onClick={() => onClick(index)}
                floatingStyles={visible ? undefined : {display: 'none'}}
            />
        );
    },
);

function isEdgeVisible(edge: number, tableElem: Element): boolean {
    const THRESHOLD = 4; // px
    const tableRect = tableElem.getBoundingClientRect();
    return tableRect.left - edge <= THRESHOLD && edge - tableRect.right <= THRESHOLD;
}
