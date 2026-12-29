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

    move(21);
    expect(cursorTop()).toBe('59.5px');
    document.dispatchEvent(new MouseEvent('mouseup'));
    expect(view.state.doc.textContent).toBe('BAC');
});
