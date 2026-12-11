import {type RefObject, useEffect, useRef, useState} from 'react';

import {throttleMouseMove} from 'src/common/utils/throttle-mouse-move';

export type ResizeDirection = 'left' | 'right';

const RESIZE_DELAY = 50;
const MIN_WIDTH = 40;
const THRESHOLD = 4;

export interface UseNodeResizingArgs {
    width?: number;
    height?: number;
    onResize?: ({width, height}: {width?: number; height?: number}) => void;
    ref: RefObject<HTMLImageElement | HTMLDivElement> | null;
    delay?: number;
    threshold?: number;
    minWidth?: number;
}

export const useNodeResizing = ({
    width,
    height,
    onResize,
    ref,
    delay = RESIZE_DELAY,
    threshold = THRESHOLD,
    minWidth = MIN_WIDTH,
}: UseNodeResizingArgs) => {
    const [resizing, setResizing] = useState(false);
    const cancelResize = useRef<() => void>();
    const [initialWidth, setInitialWidth] = useState(width);
    const [initialHeight, setInitialHeight] = useState(height);
    const [currentWidth, setCurrentWidth] = useState(width);
    const [currentHeight, setCurrentHeight] = useState(height);

    useEffect(() => () => cancelResize.current?.(), []);

    // The dimensions specified as arguments take primacy over
    // the dimensions detected during the mouse movement.
    useEffect(() => {
        if (width !== initialWidth) {
            setCurrentWidth(width);
            setInitialWidth(width);
        }
        if (height !== initialHeight) {
            setCurrentHeight(height);
            setInitialHeight(height);
        }
    }, [width, height, initialWidth, initialHeight]);

    const startResizing = (event: React.MouseEvent<HTMLElement>, direction: ResizeDirection) => {
        // prohibit the selection of text and other artifacts when resizing.
        event.preventDefault();

        const element = ref?.current;

        if (!element) {
            throw new Error('Reference element not found!');
        }
        cancelResize.current?.();
        const startX = event.pageX;
        const {width: startWidth, height: startHeight} = element.getBoundingClientRect();

        let lastWidth: number | undefined;
        let animationFrameId: number | undefined;
        const handleMouseMove = throttleMouseMove(
            (move) => {
                if (animationFrameId !== undefined) cancelAnimationFrame(animationFrameId);
                animationFrameId = requestAnimationFrame(() => resizeAt(move.pageX));
            },
            delay,
            {leading: true},
        );

        cancelResize.current = cleanup;
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
        setResizing(true);

        function handleMouseUp(release: MouseEvent) {
            cleanup();
            setResizing(false);
            resizeAt(release.pageX);
        }

        function cleanup() {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            handleMouseMove.cancel();
            if (animationFrameId !== undefined) cancelAnimationFrame(animationFrameId);
            cancelResize.current = undefined;
        }

        function resizeAt(pageX: number) {
            const diffX = pageX - startX;
            if (Math.abs(diffX) < threshold) return;

            const newWidth = Math.max(
                minWidth,
                direction === 'right' ? startWidth + diffX : startWidth - diffX,
            );
            if (newWidth === lastWidth) return;
            lastWidth = newWidth;
            const newHeight = (startHeight / startWidth) * newWidth;

            setCurrentWidth(newWidth);
            setCurrentHeight(newHeight);

            // If neither width nor height are provided, the width is set automatically.
            const shouldSetWidth =
                !initialWidth &&
                initialWidth !== 0 &&
                !(initialWidth === null && initialHeight === null);
            const shouldSetHeight = !initialHeight && initialHeight !== 0;

            onResize?.({
                width: shouldSetWidth ? undefined : newWidth,
                height: shouldSetHeight ? undefined : newHeight,
            });
        }
    };

    return {
        startResizing,
        state: {
            resizing,
            width: !initialWidth && initialWidth !== 0 ? undefined : currentWidth,
            height: !initialHeight && initialHeight !== 0 ? undefined : currentHeight,
        },
    };
};
