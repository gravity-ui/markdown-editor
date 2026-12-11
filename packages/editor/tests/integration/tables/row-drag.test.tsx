import {EditorView} from 'prosemirror-view';
import {flushSync} from 'react-dom';
import {createRoot} from 'react-dom/client';
import {assert, expect, it, onTestFinished, vi} from 'vitest';

import {Logger} from 'src/common/logger';
import {YfmTableDnDHandler} from 'src/wysiwyg/extensions/yfm/YfmTable/plugins/YfmTableControls/dnd/dnd';

import {createTableState} from '../../yfm-table-controls';

it('should update the row drop cursor during continuous dragging', () => {
    vi.useFakeTimers();
    const host = document.createElement('div');
    const view = new EditorView(host, {
        state: createTableState('#|\n|| A ||\n|| B ||\n|| C ||\n|#'),
    });
    vi.spyOn(view.dom, 'offsetParent', 'get').mockReturnValue(host);
    view.dom.querySelectorAll('tr').forEach((row, index) => {
        vi.spyOn(row, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, index * 20, 100, 20));
    });

    const firstCell = view.dom.querySelector('td');
    assert(firstCell);
    const cellPos = view.posAtDOM(firstCell, 0) - 1;
    const cellNode = view.state.doc.nodeAt(cellPos);
    assert(cellNode);
    const handler = new YfmTableDnDHandler(view, {
        cellGetPos: () => cellPos,
        cellNode,
        logger: new Logger(),
    });
    const control = document.createElement('div');
    const root = createRoot(control);
    flushSync(() =>
        root.render(
            <button
                onMouseDown={handler.row.control_handleMouseDown}
                onMouseMove={handler.row.control_handleMouseMove}
            />,
        ),
    );
    onTestFinished(() => {
        handler.destroy();
        document.dispatchEvent(new MouseEvent('mouseup'));
        root.unmount();
        view.destroy();
        vi.useRealTimers();
    });

    const button = control.querySelector('button');
    assert(button);
    button.dispatchEvent(new MouseEvent('mousedown', {bubbles: true}));
    button.dispatchEvent(new MouseEvent('mousemove', {bubbles: true, clientY: 5}));
    const move = (clientY: number) =>
        document.dispatchEvent(new MouseEvent('mousemove', {clientY}));
    const cursorTop = () =>
        host.querySelector<HTMLElement>('.prosemirror-dropcursor-block')?.style.top;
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
