import {Provider, TabProvider} from '@gravity-ui/uikit';
import {type Root, createRoot} from 'react-dom/client';
import {Simulate, act} from 'react-dom/test-utils';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {FileForm} from './FileForm';
import {ImageForm} from './ImageForm';

describe.each([
    ['file', FileForm],
    ['image', ImageForm],
] as const)('%s form', (_name, Component) => {
    let container: HTMLDivElement;
    let root: Root;
    const onSubmit = vi.fn();
    const onAttach = vi.fn();
    const onCancel = vi.fn();
    const onHostTabChange = vi.fn();

    beforeEach(() => {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        container = document.createElement('div');
        document.body.append(container);
        root = createRoot(container);
        vi.clearAllMocks();
    });

    afterEach(async () => {
        await act(async () => root.unmount());
        container.remove();
        vi.unstubAllGlobals();
    });

    async function render(attach = true) {
        await act(async () => {
            root.render(
                <Provider>
                    <TabProvider value="outer" onUpdate={onHostTabChange}>
                        <Component
                            onSubmit={onSubmit}
                            onCancel={onCancel}
                            onAttach={attach ? onAttach : undefined}
                        />
                    </TabProvider>
                </Provider>,
            );
        });
    }

    it('should switch from upload to link independently of the host tabs', async () => {
        await render();
        const tabs = container.querySelectorAll<HTMLButtonElement>('[role="tab"]');
        expect(tabs).toHaveLength(2);
        expect(tabs[0].getAttribute('aria-selected')).toBe('true');
        const panelFor = (tab: HTMLButtonElement) =>
            container.querySelector(`[role="tabpanel"][id="${tab.getAttribute('aria-controls')}"]`);
        expect(panelFor(tabs[0])?.querySelector('input[type="file"]')).toBeTruthy();
        expect(panelFor(tabs[1])).toBeTruthy();

        await act(async () => tabs[1].click());

        expect(onHostTabChange).not.toHaveBeenCalled();
        expect(tabs[1].getAttribute('aria-selected')).toBe('true');
        expect(panelFor(tabs[1])?.querySelector('input[placeholder="https://"]')).toBeTruthy();
    });

    it('should show the link fields when upload becomes unavailable', async () => {
        await render();
        await render(false);

        expect(container.querySelector('[role="tablist"], [role="tabpanel"]')).toBeNull();
        expect(container.querySelector('input[placeholder="https://"]')).not.toBeNull();
    });

    it.each([
        {isComposing: true, keyCode: 13},
        {isComposing: false, keyCode: 229},
    ])(
        'should submit on Enter after composition ends (isComposing=$isComposing, keyCode=$keyCode)',
        async ({isComposing, keyCode}) => {
            await render(false);
            const input = container.querySelector<HTMLInputElement>(
                'input[placeholder="https://"]',
            );
            if (!input) throw new Error('Link input is missing');

            await act(async () => {
                input.value = 'https://example.com/file';
                Simulate.change(input);
            });
            await act(async () => {
                Simulate.keyDown(input, {
                    key: 'Enter',
                    nativeEvent: new KeyboardEvent('keydown', {key: 'Enter', isComposing, keyCode}),
                });
            });
            expect(onSubmit).not.toHaveBeenCalled();

            await act(async () => Simulate.keyDown(input, {key: 'Enter'}));
            expect(onSubmit).toHaveBeenCalledOnce();
            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining(
                    _name === 'file'
                        ? {src: 'https://example.com/file'}
                        : {url: 'https://example.com/file'},
                ),
            );
        },
    );
});
