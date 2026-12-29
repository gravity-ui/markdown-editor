import {EditorView} from 'prosemirror-view';
import {flushSync} from 'react-dom';
import {createRoot} from 'react-dom/client';
import {assert, onTestFinished, vi} from 'vitest';

import {Logger} from 'src/common/logger';
import {YfmTableDnDHandler} from 'src/wysiwyg/extensions/yfm/YfmTable/plugins/YfmTableControls/dnd/dnd';

import {createTableState} from './yfm-table-controls';

export function createTableDrag(markup: string, type: 'row' | 'column', cellIndex = 0) {
    vi.useFakeTimers();
    const host = document.createElement('div');
    const view = new EditorView(host, {state: createTableState(markup)});
    vi.spyOn(view.dom, 'offsetParent', 'get').mockReturnValue(host);
    const table = view.dom.querySelector('table');
    assert(table);
    const cellPos = view.posAtDOM(table.rows[0].cells[cellIndex], 0) - 1;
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
                onMouseDown={handler[type].control_handleMouseDown}
                onMouseMove={handler[type].control_handleMouseMove}
            />,
        ),
    );
    onTestFinished(() => {
        if (!view.isDestroyed) destroy();
        document.dispatchEvent(new MouseEvent('mouseup'));
        root.unmount();
        vi.useRealTimers();
    });

    const button = control.querySelector('button');
    assert(button);
    return {
        host,
        view,
        table,
        destroy,
        cursor: () => host.querySelector<HTMLElement>('.prosemirror-dropcursor-block'),
        start() {
            button.dispatchEvent(new MouseEvent('mousedown', {bubbles: true}));
            button.dispatchEvent(
                new MouseEvent('mousemove', {bubbles: true, clientX: 5, clientY: 5}),
            );
        },
    };

    function destroy() {
        handler.destroy();
        view.destroy();
    }
}
