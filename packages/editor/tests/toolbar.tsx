import type {ReactNode} from 'react';

import {Provider} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {onTestFinished, vi} from 'vitest';

export function mountToolbar(element: ReactNode, mobile = true) {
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
        act(() =>
            root.render(
                <Provider lang="en" mobile={isMobile}>
                    {element}
                </Provider>,
            ),
        );
    }
    setMobile(mobile);
    return {container, root, setMobile};
}

export async function hover(element: HTMLElement) {
    vi.useFakeTimers();
    await act(async () => {
        element.dispatchEvent(new MouseEvent('mouseenter'));
        await vi.runAllTimersAsync();
    });
}
