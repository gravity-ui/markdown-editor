import {expect, it, vi} from 'vitest';

import {createTableDrag} from '../../yfm-table-drag';

const markup = '#|\n|| A | B ||\n|| C | D ||\n|#';

it.each(['row', 'column'] as const)(
    'should stop the %s drag if the editor is destroyed during the first transaction',
    (type) => {
        const {view, start, destroy} = createTableDrag(markup, type);
        view.setProps({dispatchTransaction: destroy});

        start();

        expect(view.isDestroyed).toBe(true);
        expect(view.dragging).toBeNull();
    },
);

it('should cancel pending row drag updates when the editor is destroyed', () => {
    const {host, view, start, destroy} = createTableDrag(markup, 'row');
    host.style.overflowY = 'auto';
    vi.spyOn(host, 'scrollHeight', 'get').mockReturnValue(200);
    const move = () => document.dispatchEvent(new MouseEvent('mousemove', {clientY: 50}));
    const initialTimers = vi.getTimerCount();

    start();
    move();
    expect(view.dragging).not.toBeNull();
    destroy();
    move();
    host.dispatchEvent(new Event('scroll'));

    expect(vi.getTimerCount()).toBe(initialTimers);
});
