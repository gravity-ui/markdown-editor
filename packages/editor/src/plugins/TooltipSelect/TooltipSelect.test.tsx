import {Provider} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';
import {Simulate, act} from 'react-dom/test-utils';
import {expect, it, vi} from 'vitest';

import {TooltipButton} from './TooltipSelect';

it('should find a JSX option by its search label', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const anchor = document.body.appendChild(document.createElement('div'));
    const root = createRoot(anchor);

    try {
        await act(async () => {
            root.render(
                <Provider>
                    <TooltipButton
                        withSearch
                        domRef={anchor}
                        items={[
                            {value: 'en', content: <b>English</b>},
                            {value: 'fr', content: <b>French</b>},
                        ]}
                        getOptionText={(option) => (option.value === 'en' ? 'English' : 'French')}
                        onUpdate={vi.fn()}
                    />
                </Provider>,
            );
        });
        const trigger = document.querySelector<HTMLButtonElement>('button[role="combobox"]');
        if (!trigger) throw new Error('Select trigger is missing');
        await act(async () => trigger.click());
        const filter = document.querySelector<HTMLInputElement>('input[role="combobox"]');
        if (!filter) throw new Error('Search input is missing');
        await act(async () => {
            filter.value = 'English';
            Simulate.change(filter);
        });
        expect(
            Array.from(document.querySelectorAll('[role="option"]'), (el) => el.textContent),
        ).toEqual(['English']);
    } finally {
        await act(async () => root.unmount());
        anchor.remove();
        vi.unstubAllGlobals();
    }
});
