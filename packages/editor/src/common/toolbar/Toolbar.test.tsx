import type {ReactNode} from 'react';

import {Provider} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';
import {renderToString} from 'react-dom/server';
import {act} from 'react-dom/test-utils';
import {assert, expect, it, onTestFinished, vi} from 'vitest';

import {EventEmitter} from '../utils/event-emitter';

import {
    FlexToolbar,
    Toolbar,
    ToolbarButtonView,
    ToolbarDataType,
    type ToolbarEvents,
    useToolbarContext,
} from './index';

const action = {
    id: 'action',
    title: 'Action',
    type: ToolbarDataType.SingleButton,
    icon: {data: () => null},
    exec: () => {},
    isActive: () => false,
    isEnable: () => true,
};

const list = {
    id: 'list',
    type: ToolbarDataType.ListButton,
    title: 'List',
    icon: action.icon,
    data: [action],
};

it('should reject useToolbarContext outside a toolbar', () => {
    expect(() => renderToString(<CustomControl />)).toThrow(
        'useToolbarContext must be used within Toolbar or FlexToolbar',
    );
});

it('should use the nearest toolbar handlers when two toolbars share events', () => {
    const calls: string[] = [];
    const shared = toolbarProps();
    const custom = {
        id: 'custom',
        type: ToolbarDataType.ReactComponent,
        width: 28,
        component: CustomControl,
    };
    const {container} = mountToolbar(
        <>
            <Toolbar {...shared} data={[[custom]]} focus={() => calls.push('first focus')} />
            <FlexToolbar
                {...shared}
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

it('should move list actions to overflow only when the list does not fit on desktop', () => {
    const {container, setMobile} = mountToolbar(
        <FlexToolbar
            {...toolbarProps()}
            dotsTitle="More actions"
            data={[[list]]}
            hiddenActions={[action]}
        />,
    );
    const buttons = () =>
        Array.from(container.querySelectorAll('button'), (button) => button.ariaLabel);

    expect(buttons()).toEqual(['List']);
    setMobile(false);
    expect(buttons()).toEqual(['More actions']);
    setMobile(true);
    expect(buttons()).toEqual(['List']);
});

it('should hide button tooltips on mobile and keep the disabled hint', async () => {
    const props = {active: false, onClick: () => {}, icon: action.icon, title: action.title};
    const {container, setMobile} = mountToolbar(
        <>
            <ToolbarButtonView {...props} enabled />
            <ToolbarButtonView {...props} enabled={false} hintWhenDisabled="Select text" />
        </>,
        false,
    );
    const [enabled, disabled] = container.querySelectorAll('button');
    vi.useFakeTimers();

    await hover(enabled);
    expect(document.querySelector('.g-action-tooltip')?.textContent).toBe(action.title);

    setMobile(true);
    expect(document.querySelector('.g-action-tooltip')).toBeNull();
    expect(enabled.getAttribute('aria-label')).toBe(action.title);
    await hover(disabled);
    expect(
        document.querySelector('.g-md-toolbar-button__action-disabled-tooltip')?.textContent,
    ).toBe('Select text');
});

it('should keep focus in an open list when mobile mode hides item hints', async () => {
    vi.useFakeTimers();
    const exec = vi.fn();
    const data = [{...action, exec, hotkey: 'Ctrl+B', hint: 'Hint', preview: 'Preview'}];
    const {container, setMobile} = mountToolbar(
        <Toolbar {...toolbarProps()} data={[[{...list, data}]]} />,
        false,
    );
    act(() => container.querySelector('button')?.click());
    const item = document.querySelector<HTMLElement>('[role="menuitem"]');
    assert(item?.parentElement);
    act(() => item.focus());
    await hover(item.parentElement);
    expect(document.querySelector('.g-md-preview-tooltip')?.textContent).toBe('Preview');
    expect(item.querySelector('kbd')).not.toBeNull();

    setMobile(true);
    expect(document.querySelector('.g-md-preview-tooltip')).toBeNull();
    expect(document.activeElement).toBe(item);
    expect(item.querySelector('kbd')).toBeNull();
    expect(item.querySelector('.g-md-toolbar-list-button__hint')).toBeNull();

    setMobile(false);
    expect(document.activeElement).toBe(item);
    expect(item.querySelector('.g-md-toolbar-list-button__hint')).not.toBeNull();
    act(() => item.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true})));
    expect(exec).toHaveBeenCalledTimes(1);
});

it('should keep an open popup and its input when mobile mode changes', () => {
    const popup = {...action, type: ToolbarDataType.ButtonPopup, renderPopup: () => <input />};
    const {container, setMobile} = mountToolbar(
        <Toolbar {...toolbarProps()} data={[[popup]]} />,
        false,
    );
    act(() => container.querySelector('button')?.click());
    const input = container.querySelector('input');
    assert(input);
    input.value = 'Draft';
    setMobile(true);
    expect(container.querySelector('input')?.value).toBe('Draft');
});

function toolbarProps() {
    return {editor: {}, events: new EventEmitter<ToolbarEvents>(), focus: () => {}};
}

async function hover(element: HTMLElement) {
    await act(async () => {
        element.dispatchEvent(new MouseEvent('mouseenter'));
        await vi.runAllTimersAsync();
    });
}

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

function mountToolbar(element: ReactNode, mobile = true) {
    const bodyClass = document.body.className;
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const container = document.body.appendChild(document.createElement('div'));
    const root = createRoot(container);
    onTestFinished(() => {
        act(() => root.unmount());
        container.remove();
        document.body.className = bodyClass;
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });
    function setMobile(isMobile: boolean) {
        act(() => root.render(<Provider mobile={isMobile}>{element}</Provider>));
    }
    setMobile(mobile);
    return {container, root, setMobile};
}
