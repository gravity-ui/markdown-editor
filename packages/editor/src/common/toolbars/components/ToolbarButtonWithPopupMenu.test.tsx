import {act} from 'react-dom/test-utils';
import {assert, expect, it} from 'vitest';

import {
    type ToolbarEvents,
    ToolbarProvider,
    type ToolbarProviderProps,
} from 'src/common/toolbar/context';
import {EventEmitter} from 'src/common/utils/event-emitter';

import {mountToolbar} from '../../../../tests/toolbar';

import {ToolbarButtonWithPopupMenu} from './ToolbarButtonWithPopupMenu';
import {ToolbarColors} from './ToolbarColors';

it('should hide the color menu tooltip when switching to mobile', async () => {
    const {button, setMobile} = mountMenu(<ToolbarColors enable exec={() => {}} />);
    await act(async () => button.focus());
    expect(document.querySelector('.g-action-tooltip')?.textContent).toBe(button.ariaLabel);

    setMobile(true);
    expect(document.activeElement).toBe(button);
    expect(document.querySelector('.g-action-tooltip')).toBeNull();
});

it('should show and run commands from a group named __proto__ alongside regular groups', async () => {
    const icon = () => null;
    const calls: string[] = [];
    const action = {
        isActive: () => false,
        isEnable: () => true,
        run: () => calls.push('run'),
        meta() {},
    };
    const {container, button} = mountMenu(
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

    await act(async () => button.click());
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
        const {container, button} = mountMenu(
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
        await act(async () => button.click());
        const item = container.querySelector(`[role="menuitem"][aria-label="${label}"]`);
        assert(item);

        await act(async () =>
            item.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true})),
        );

        expect(calls).toEqual(['focus', ...exec, `colorify:${color}`]);
    },
);

function mountMenu(
    content: React.ReactElement,
    handles: Pick<ToolbarProviderProps<null>, 'focus' | 'onAction'> = {focus: () => {}},
) {
    const {container, setMobile} = mountToolbar(
        <ToolbarProvider editor={null} events={new EventEmitter<ToolbarEvents>()} {...handles}>
            {content}
        </ToolbarProvider>,
        false,
    );
    const button = container.querySelector('button');
    assert(button);
    return {container, button, setMobile};
}
