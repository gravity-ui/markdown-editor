import {Provider} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {afterEach, assert, beforeEach, describe, expect, it, vi} from 'vitest';

import {EventEmitter} from '../utils/event-emitter';

import {ToolbarListButton} from './ToolbarListButton';
import {type ToolbarEvents, ToolbarProvider} from './context';

describe('ToolbarListButton', () => {
    let container: HTMLDivElement;
    let root: ReturnType<typeof createRoot>;

    beforeEach(() => {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        container = document.body.appendChild(document.createElement('div'));
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        vi.unstubAllGlobals();
    });

    it.each([
        {state: 'an enabled', enabled: true, called: 1},
        {state: 'a disabled', enabled: false, called: 0},
    ])('should handle Enter on $state item', async ({enabled, called}) => {
        const exec = vi.fn();
        await act(async () =>
            root.render(
                <Provider lang="en">
                    <ToolbarProvider
                        editor={null}
                        events={new EventEmitter<ToolbarEvents>()}
                        focus={() => {}}
                    >
                        <ToolbarListButton
                            qa="list"
                            editor={null}
                            icon={{data: () => null}}
                            title="List"
                            alwaysActive
                            data={[
                                {
                                    id: 'item',
                                    title: 'Item',
                                    icon: {data: () => null},
                                    exec,
                                    isActive: () => false,
                                    isEnable: () => enabled,
                                },
                            ]}
                        />
                    </ToolbarProvider>
                </Provider>,
            ),
        );
        const button = container.querySelector('[data-qa="list"]');
        assert(button instanceof HTMLElement);
        await act(async () => button.click());

        const item = document.querySelector('[role="menuitem"][aria-label="Item"]');
        assert(item);
        await act(async () =>
            item.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true})),
        );

        expect(exec).toHaveBeenCalledTimes(called);
    });
});
