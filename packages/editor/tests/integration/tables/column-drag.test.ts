import {expect, it, vi} from 'vitest';

import {createTableState} from '../../yfm-table-controls';
import {createTableDrag} from '../../yfm-table-drag';

type ColumnDrag = {
    direction: 'ltr' | 'rtl';
    from: number;
    to: number;
    edge: 'left' | 'right';
    markerCell?: number;
};

it.each([
    {direction: 'ltr', from: 0, to: 1, edge: 'right', order: 'BACEDF'},
    {direction: 'ltr', from: 2, to: 0, edge: 'left', order: 'CABFDE'},
    {direction: 'rtl', from: 0, to: 2, edge: 'left', order: 'BCAEFD'},
    {direction: 'rtl', from: 2, to: 0, edge: 'right', order: 'CABFDE'},
] as const)(
    'should move column $from to the $edge of column $to in $direction',
    ({order, ...drag}) => {
        const markup = '#|\n|| A | B | C ||\n|| D | E | F ||\n|#';
        const doc = dragColumn(markup, drag);
        expect(doc.textContent).toBe(order);
    },
);

it('should skip a boundary inside a merged cell in RTL', () => {
    const markup = '#|\n|| A | B | C | D ||\n|| E | F | > | H ||\n|#';
    const doc = dragColumn(markup, {direction: 'rtl', from: 0, to: 1, edge: 'left', markerCell: 2});
    expect(doc).toMatchNode(
        createTableState('#|\n|| B | C | A | D ||\n|| F | > | E | H ||\n|#').doc,
    );
});

it('should move a merged column group together in RTL', () => {
    const markup = '#|\n|| A | > | B ||\n|| C | D | E ||\n|#';
    const doc = dragColumn(markup, {direction: 'rtl', from: 0, to: 1, edge: 'left'});
    expect(doc).toMatchNode(createTableState('#|\n|| B | A | > ||\n|| E | C | D ||\n|#').doc);
});

function dragColumn(markup: string, {direction, from, to, edge, markerCell = to}: ColumnDrag) {
    const {view, table, start, cursor} = createTableDrag(markup, 'column', from);
    table.style.direction = direction;
    const cells = table.rows[0].cells;
    const visualOrder = Array.from(cells);
    if (direction === 'rtl') visualOrder.reverse();
    let x = 0;
    for (const cell of visualOrder) {
        const rect = new DOMRect(x, 0, cell.colSpan * 100, 20);
        vi.spyOn(cell, 'getBoundingClientRect').mockReturnValue(rect);
        x = rect.right;
    }

    start();
    const target = cells[to].getBoundingClientRect();
    const clientX = target.left + target.width / 2;
    document.dispatchEvent(new MouseEvent('mousemove', {clientX}));
    vi.advanceTimersByTime(100);
    const boundary = cells[markerCell].getBoundingClientRect()[edge];
    expect(cursor()?.style.left).toBe(boundary - 0.5 + 'px');
    document.dispatchEvent(new MouseEvent('mouseup', {clientX}));
    return view.state.doc;
}
