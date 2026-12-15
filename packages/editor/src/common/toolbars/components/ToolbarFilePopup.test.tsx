import {Provider, Toaster, ToasterProvider} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {assert, expect, it, onTestFinished, vi} from 'vitest';

import {Toolbar, ToolbarDataType, type ToolbarEvents} from 'src/common/toolbar';
import {EventEmitter} from 'src/common/utils/event-emitter';

import {ToolbarFilePopup} from './ToolbarFilePopup';

it('should focus, submit, and report a link in order when Enter is pressed', async () => {
    const calls = await openFilePopup();
    const input = document.body.querySelector('input[placeholder="https://"]');
    assert(input);

    await act(async () =>
        input.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true})),
    );

    expect(calls).toEqual(['focus', 'submit', 'addFile']);
    expect(document.body.contains(input)).toBe(false);
});

it('should close the popup and return focus without reporting an action on cancel', async () => {
    const calls = await openFilePopup();
    const cancel = Array.from(document.body.querySelectorAll('button')).find(
        (button) => button.textContent === 'Cancel',
    );
    assert(cancel);

    await act(async () => cancel.click());

    expect(document.body.contains(cancel)).toBe(false);
    expect(calls).toEqual(['focus']);
});

async function openFilePopup() {
    const calls: string[] = [];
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
                <ToasterProvider toaster={new Toaster()}>
                    <Toolbar
                        editor={null}
                        events={new EventEmitter<ToolbarEvents>()}
                        focus={() => calls.push('focus')}
                        onAction={(id) => calls.push(id)}
                        data={[
                            [
                                {
                                    id: 'file',
                                    type: ToolbarDataType.ButtonPopup,
                                    title: 'Attach file',
                                    icon: {data: () => null},
                                    isActive: () => false,
                                    isEnable: () => true,
                                    exec: () => {},
                                    renderPopup: ({anchorElement, hide}) => (
                                        <ToolbarFilePopup
                                            anchorElement={anchorElement}
                                            hide={hide}
                                            onSubmit={() => calls.push('submit')}
                                        />
                                    ),
                                },
                            ],
                        ]}
                    />
                </ToasterProvider>
            </Provider>,
        ),
    );
    const button = container.querySelector('button');
    assert(button);
    await act(async () => button.click());
    return calls;
}
