import type {Page} from '@playwright/test';

import {expect, test} from 'playwright/core';

import {DualModeExample, MarkupOnlyExample} from './ModeContexts.helpers';

test.describe('Mode contexts', () => {
    test.use({permissions: ['clipboard-read', 'clipboard-write']});

    test('should copy the standalone markup document @markup', async ({mount, editor, page}) => {
        await mount(<MarkupOnlyExample />);
        await editor.locators.contenteditable.fill('Edited source');
        await editor.clickMainToolbarButton('Copy markup source');
        await expectClipboardText(page, 'Edited source');
    });

    test('should copy the markup document while WYSIWYG is active @wysiwyg @markup', async ({
        mount,
        editor,
        page,
    }) => {
        await mount(<DualModeExample />);
        await editor.locators.contenteditable.fill('Edited visually');
        await editor.clickMainToolbarButton('Copy markup source');
        await expectClipboardText(page, 'Meeting notes');
        await editor.assertMode('wysiwyg');

        await editor.switchMode('markup');
        await editor.clickMainToolbarButton('Copy markup source');
        await expectClipboardText(page, 'Edited visually');
    });
});

function expectClipboardText(page: Page, expected: string) {
    return expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(expected);
}
