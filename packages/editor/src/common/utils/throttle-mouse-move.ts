/** Keeps the latest move for the trailing edge of each interval. */
export function throttleMouseMove(
    handler: (event: MouseEvent) => void,
    delay: number,
    {leading}: {leading: boolean},
) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending: MouseEvent | undefined;
    // lastMoveAt detects a pause. windowStart limits the wait while the mouse keeps moving.
    let lastMoveAt: number | undefined;
    let windowStart = 0;

    return Object.assign(move, {flush, cancel});

    function move(event: MouseEvent) {
        const now = Date.now();
        const startWindow =
            lastMoveAt === undefined ||
            now < lastMoveAt ||
            now - lastMoveAt >= delay ||
            now - windowStart >= delay;
        const invokeNow = startWindow && (leading || timer !== undefined);
        lastMoveAt = now;
        pending = event;

        if (startWindow) {
            windowStart = now;
            clearTimeout(timer);
            timer = undefined;
        }
        timer ??= setTimeout(flush, delay);
        if (invokeNow) invoke(event, now);
    }

    function flush() {
        clearTimeout(timer);
        timer = undefined;
        if (pending) invoke(pending, Date.now());
    }

    function invoke(event: MouseEvent, now: number) {
        pending = undefined;
        windowStart = now;
        handler(event);
    }

    function cancel() {
        clearTimeout(timer);
        timer = undefined;
        pending = undefined;
        lastMoveAt = undefined;
    }
}
