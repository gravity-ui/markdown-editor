import {act} from 'react-dom/test-utils';
import {assert, expect, it, vi} from 'vitest';

import {type ToolbarEvents, ToolbarProvider} from 'src/common/toolbar/context';
import {EventEmitter} from 'src/common/utils/event-emitter';
import {ActionsManager} from 'src/wysiwyg/core/ActionsManager';

import {hover, mountToolbar} from '../../../../tests/toolbar';
import {wHeading1ItemData} from '../w-heading-config';

import {ToolbarSelect} from './ToolbarSelect';

it('should hide shortcuts, hints and previews in the open select on mobile', async () => {
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), {matches: false}));
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            disconnect() {}
        },
    );
    const editor = new ActionsManager();
    const item = {...wHeading1ItemData, hint: 'Hint', isActive: () => true};
    const {container, setMobile} = mountToolbar(
        <ToolbarProvider
            editor={editor}
            events={new EventEmitter<ToolbarEvents>()}
            focus={() => {}}
        >
            <ToolbarSelect editor={editor} items={[item]} />
        </ToolbarProvider>,
        false,
    );
    const trigger = container.querySelector<HTMLButtonElement>('button[role="combobox"]');
    assert(trigger);
    await act(async () => trigger.click());

    await expectOptionDetails(true);
    setMobile(true);
    await expectOptionDetails(false);
});

async function expectOptionDetails(visible: boolean) {
    const option = document.querySelector<HTMLElement>('[role="option"] [aria-label]');
    assert(option);
    await hover(option);
    expect(Boolean(document.querySelector('.g-md-preview-tooltip'))).toBe(visible);
    expect(Boolean(option.querySelector('kbd'))).toBe(visible);
    expect(Boolean(option.querySelector('.g-md-toolbar-select__item-hint'))).toBe(visible);
}
