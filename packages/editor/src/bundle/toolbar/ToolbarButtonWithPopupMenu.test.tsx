import {Provider} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {assert, expect, it, vi} from 'vitest';

import {ToolbarButtonWithPopupMenu} from './ToolbarButtonWithPopupMenu';

it('should show commands from a group named __proto__ alongside regular groups', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const container = document.body.appendChild(document.createElement('div'));
    const root = createRoot(container);
    const icon = () => null;
    const action = {isActive: () => false, isEnable: () => true, run: vi.fn(), meta: vi.fn()};

    try {
        await act(async () =>
            root.render(
                <Provider>
                    <ToolbarButtonWithPopupMenu
                        disablePortal
                        title="Commands"
                        focus={vi.fn()}
                        icon={{data: icon}}
                        menuItems={[
                            {id: 'bold', text: 'Bold', group: 'Format', icon, action},
                            {id: 'custom', text: 'Custom', group: '__proto__', icon, action},
                            {id: 'italic', text: 'Italic', group: 'Format', icon, action},
                        ]}
                    />
                </Provider>,
            ),
        );
        const button = container.querySelector('button');
        assert(button);
        await act(async () => button.click());

        const items = container.querySelectorAll('[role="menuitem"]');
        expect(Array.from(items, (item) => item.textContent)).toEqual(['Bold', 'Italic', 'Custom']);
    } finally {
        act(() => root.unmount());
        container.remove();
        vi.unstubAllGlobals();
    }
});
