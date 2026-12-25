import {expect, it, vi} from 'vitest';

import {createTableDrag} from '../../yfm-table-drag';

it('should update the row drop cursor during continuous dragging', () => {
    const {view, table, start, cursor} = createTableDrag(
        '#|\n|| A ||\n|| B ||\n|| C ||\n|#',
        'row',
    );
    table.querySelectorAll('tr').forEach((row, index) => {
        vi.spyOn(row, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, index * 20, 100, 20));
    });

    start();
    const move = (clientY: number) =>
        document.dispatchEvent(new MouseEvent('mousemove', {clientY}));
    const cursorTop = () => cursor()?.style.top;
    vi.advanceTimersByTime(0.8);
    move(21);
    vi.advanceTimersByTime(90);
    move(30);
    expect(cursorTop()).toBeUndefined();
    vi.advanceTimersByTime(10);
    expect(cursorTop()).toBe('39.5px');

    vi.advanceTimersByTime(85);
    move(30);
    vi.advanceTimersByTime(14.5);
    move(50);
    expect(cursorTop()).toBe('59.5px');

    move(10);
    expect(cursorTop()).toBe('59.5px');
    document.dispatchEvent(new MouseEvent('mouseup', {clientY: 21}));
    expect(view.state.doc.textContent).toBe('BAC');
});

it('should update the row drop target when the table scrolls under a stationary pointer', () => {
    const {host, view, table, start, cursor} = createTableDrag(
        '#|\n|| A ||\n|| B ||\n|| C ||\n|| D ||\n|#',
        'row',
    );
    const scroller = host.appendChild(document.createElement('div'));
    scroller.append(view.dom);
    scroller.style.overflowY = 'auto';
    vi.spyOn(scroller, 'scrollHeight', 'get').mockReturnValue(160);
    table.querySelectorAll('tr').forEach((row, index) => {
        vi.spyOn(row, 'getBoundingClientRect').mockImplementation(
            () => new DOMRect(0, index * 40 - scroller.scrollTop, 100, 40),
        );
    });

    start();
    document.dispatchEvent(new MouseEvent('mousemove', {clientY: 60}));
    vi.advanceTimersByTime(100);
    expect(cursor()?.style.top).toBe('79.5px');

    scrollTo(30);
    expect(cursor()?.style.top).toBe('89.5px');
    scrollTo(40);
    expect(cursor()?.style.top).toBe('79.5px');

    // The mouse can go up before the next scroll event.
    scroller.scrollTop = 80;
    document.dispatchEvent(new MouseEvent('mouseup', {clientY: 60}));
    expect(view.state.doc.textContent).toBe('BCDA');

    function scrollTo(top: number) {
        scroller.scrollTop = top;
        scroller.dispatchEvent(new Event('scroll'));
        vi.advanceTimersByTime(100);
    }
});
