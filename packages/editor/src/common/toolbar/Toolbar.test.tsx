import type {ReactNode} from 'react';

import {ThemeProvider} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';
import {renderToString} from 'react-dom/server';
import {act} from 'react-dom/test-utils';
import {assert, expect, it, onTestFinished, vi} from 'vitest';

import {EventEmitter} from '../utils/event-emitter';

import {
    FlexToolbar,
    Toolbar,
    ToolbarDataType,
    type ToolbarEvents,
    useToolbarContext,
} from './index';

const action = {
    id: 'action',
    title: 'Action',
    type: ToolbarDataType.SingleButton as const,
    icon: {data: () => null},
    exec: () => {},
    isActive: () => false,
    isEnable: () => true,
};

it('should reject useToolbarContext outside a toolbar', () => {
    expect(() => renderToString(<CustomControl />)).toThrow(
        'useToolbarContext must be used within Toolbar or FlexToolbar',
    );
});

it('should use the nearest toolbar handlers when two toolbars share events', () => {
    const calls: string[] = [];
    const shared = {editor: {}, events: new EventEmitter<ToolbarEvents>()};
    const custom = {
        id: 'custom',
        type: ToolbarDataType.ReactComponent as const,
        width: 28,
        component: CustomControl,
    };
    const {container} = mountToolbar(
        <>
            <Toolbar {...shared} data={[[custom]]} focus={() => calls.push('first focus')} />
            <FlexToolbar
                {...shared}
                display="scroll"
                dotsTitle="More actions"
                data={[[{...action, exec: () => calls.push('exec')}]]}
                focus={() => calls.push('second focus')}
                onAction={(id) => calls.push(id)}
            />
        </>,
    );

    const [first, second] = container.querySelectorAll('button');
    act(() => first.click());
    act(() => second.click());
    expect(calls).toEqual(['first focus', 'second focus', 'exec', 'action']);
});

it('should update visible and overflow actions after batched editor events', () => {
    const editor = {enabled: true};
    const events = new EventEmitter<ToolbarEvents>();
    const item = {...action, isEnable: () => editor.enabled};
    const {container, root} = mountToolbar(
        <FlexToolbar
            editor={editor}
            events={events}
            focus={() => {}}
            display="scroll"
            dotsTitle="More actions"
            data={[[item]]}
            hiddenActions={[{...item, id: 'overflow', title: 'Overflow'}]}
        />,
    );

    const button = container.querySelector('[data-toolbar-item="action"]');
    const more = container.querySelector('[data-qa="g-md-toolbar-more-action"]');
    assert(button instanceof HTMLButtonElement && more instanceof HTMLButtonElement);

    act(() => more.click());
    const overflowItem = () =>
        document.querySelector<HTMLElement>('[role="menuitem"][aria-label="Overflow"]');

    function update(enabled: boolean) {
        editor.enabled = enabled;
        events.emit('update', null);
    }

    expect([button.disabled, overflowItem()?.tabIndex]).toEqual([false, 0]);
    act(() => update(false));
    expect([button.disabled, overflowItem()?.tabIndex]).toEqual([true, -1]);
    act(() => {
        update(true);
        update(false);
    });
    expect([button.disabled, overflowItem()?.tabIndex]).toEqual([true, -1]);

    act(() => root.render(null));
    expect(events.countOf('update')).toBe(0);
});

it('should keep actions from visible list buttons out of the overflow menu', () => {
    const list = {
        id: 'list',
        type: ToolbarDataType.ListButton as const,
        title: 'List',
        icon: action.icon,
        data: [action],
    };
    const {container} = mountToolbar(
        <FlexToolbar
            editor={{}}
            events={new EventEmitter<ToolbarEvents>()}
            focus={() => {}}
            display="scroll"
            dotsTitle="More actions"
            data={[[list]]}
            hiddenActions={[action]}
        />,
    );

    expect(container.querySelector('button[aria-label="List"]')).not.toBeNull();
    expect(container.querySelector('[data-qa="g-md-toolbar-more-action"]')).toBeNull();
});

function CustomControl() {
    const {focus, onAction} = useToolbarContext();
    return (
        <button
            onClick={() => {
                focus();
                onAction('custom');
            }}
        >
            Custom
        </button>
    );
}

function mountToolbar(element: ReactNode) {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const container = document.body.appendChild(document.createElement('div'));
    const root = createRoot(container);
    onTestFinished(() => {
        act(() => root.unmount());
        container.remove();
        vi.unstubAllGlobals();
    });
    act(() => root.render(<ThemeProvider>{element}</ThemeProvider>));
    return {container, root};
}
