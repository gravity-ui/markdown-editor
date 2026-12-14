import {Provider} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {assert, expect, it, onTestFinished, vi} from 'vitest';

import {
    type ToolbarEvents,
    ToolbarProvider,
    type ToolbarProviderProps,
} from 'src/common/toolbar/context';
import {EventEmitter} from 'src/common/utils/event-emitter';

import {ToolbarButtonWithPopupMenu} from './ToolbarButtonWithPopupMenu';
import {ToolbarColors} from './ToolbarColors';

it('should show and run commands from a group named __proto__ alongside regular groups', async () => {
    const icon = () => null;
    const calls: string[] = [];
    const action = {
        isActive: () => false,
        isEnable: () => true,
        run: () => calls.push('run'),
        meta() {},
    };
    const container = await openMenu(
        <ToolbarButtonWithPopupMenu
            disablePortal
            title="Commands"
            icon={{data: icon}}
            menuItems={[
                {id: 'bold', text: 'Bold', group: 'Format', icon, action},
                {id: 'custom', text: 'Custom', group: '__proto__', icon, action},
                {id: 'italic', text: 'Italic', group: 'Format', icon, action},
            ]}
        />,
        {focus: () => {}, onAction: (id) => calls.push(id)},
    );

    const items = container.querySelectorAll<HTMLElement>('[role="menuitem"]');
    expect(Array.from(items, (item) => item.textContent)).toEqual(['Bold', 'Italic', 'Custom']);
    await act(async () => items[2].click());
    expect(calls).toEqual(['run', 'custom']);
});

it.each([
    {label: 'Red', color: 'red', exec: ['exec:red']},
    {label: 'Default', color: 'default', exec: []},
])(
    'should report a single colorify action when Enter selects $label',
    async ({label, color, exec}) => {
        const calls: string[] = [];
        const container = await openMenu(
            <ToolbarColors
                disablePortal
                enable
                withDefault
                exec={(value) => calls.push(`exec:${value}`)}
            />,
            {
                focus: () => calls.push('focus'),
                onAction: (id, attrs) => calls.push(attrs ? `${id}:${attrs.color}` : id),
            },
        );
        const item = container.querySelector(`[role="menuitem"][aria-label="${label}"]`);
        assert(item);

        await act(async () =>
            item.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true})),
        );

        expect(calls).toEqual(['focus', ...exec, `colorify:${color}`]);
    },
);

async function openMenu(
    content: React.ReactElement,
    handles: Pick<ToolbarProviderProps<null>, 'focus' | 'onAction'> = {focus: () => {}},
) {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const container = document.body.appendChild(document.createElement('div'));
    const root = createRoot(container);
    onTestFinished(() => {
        act(() => root.unmount());
        container.remove();
        vi.unstubAllGlobals();
    });

    await act(async () =>
        root.render(
            <Provider lang="en">
                <ToolbarProvider
                    editor={null}
                    events={new EventEmitter<ToolbarEvents>()}
                    {...handles}
                >
                    {content}
                </ToolbarProvider>
            </Provider>,
        ),
    );
    const button = container.querySelector('button');
    assert(button);
    await act(async () => button.click());

    return container;
}
