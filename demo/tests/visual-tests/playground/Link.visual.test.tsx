import type {Page} from '@playwright/test';
import dd from 'ts-dedent';

import {expect, test} from 'playwright/core';

import {Playground} from './Playground.helpers';

test.describe('Link', () => {
    test.beforeEach(async ({editor, mount, page}) => {
        const initialMarkup = ``;

        await mount(<Playground initial={initialMarkup} width="100%" style={{width: 812}} />);
        await page.setViewportSize({height: 500, width: 812});
        await editor.switchMode('wysiwyg');
    });

    test.describe('single-character selection', () => {
        test.beforeEach(async ({editor, actions, page}) => {
            await editor.fill('before a after');
            await editor.press('ControlOrMeta+End');
            await actions.pressFocused('ArrowLeft', ' after'.length);
            await actions.pressFocused('Shift+ArrowLeft');
            await expectTextSelection(page, {from: 8, to: 9});
            await actions.pressFocused('ControlOrMeta+k');
            await expect(page.locator('.g-md-link-tooltip-view')).toBeVisible();
        });

        test('should save a single-character link @wysiwyg', async ({editor, actions, page}) => {
            const popup = page.locator('.g-md-link-tooltip-view');

            await popup.locator('input').fill('https://example.com');
            await actions.pressFocused('Enter');

            const link = editor.getBySelectorInContenteditable('a');
            await expect(link).toHaveText('a');
            await expect(link).toHaveAttribute('href', 'https://example.com');
            await expect(popup).toBeHidden();
        });

        test('should cancel a single-character link without leaving an empty link @wysiwyg', async ({
            editor,
            actions,
            page,
        }) => {
            await actions.pressFocused('Escape');

            await expect(page.locator('.g-md-link-tooltip-view')).toBeHidden();
            await expect(editor.getBySelectorInContenteditable('a')).toHaveCount(0);
            await expect(editor.getByTextInContenteditable('before a after')).toBeVisible();
        });
    });

    test.describe('selection with a trailing line break and spaces', () => {
        test.beforeEach(async ({editor, actions, page}) => {
            await editor.fill('before word');
            await editor.press('ControlOrMeta+End');
            await editor.press('Shift+Enter');
            await editor.pressSequentially('   after');
            await actions.pressFocused('ArrowLeft', 'after'.length);
            await actions.pressFocused('Shift+ArrowLeft', 'word'.length + 1 + 3);
            await expectTextSelection(page, {from: 8, to: 16});
            await actions.pressFocused('ControlOrMeta+k');
            await expect(page.locator('.g-md-link-tooltip-view')).toBeVisible();
        });

        test('should save a link with a trailing line break and spaces @wysiwyg', async ({
            editor,
            actions,
            page,
        }) => {
            const popup = page.locator('.g-md-link-tooltip-view');

            await popup.locator('input').fill('https://example.com');
            await actions.pressFocused('Enter');

            await expect(popup).toBeHidden();
            const link = editor.getBySelectorInContenteditable('a');
            await expect(link).toHaveCount(1);
            await expect(link).toHaveText('word');
            await expect(link).toHaveAttribute('href', 'https://example.com');
            await expect(editor.getBySelectorInContenteditable('br')).toHaveCount(1);
            await expect(editor.getBySelectorInContenteditable('p')).toHaveText(
                'before word   after',
            );
            await editor.switchMode('markup');
            await expect(
                editor.getByTextInContenteditable('[word](https://example.com)'),
            ).toBeVisible();
        });

        test('should cancel a link with a trailing line break and spaces @wysiwyg', async ({
            editor,
            actions,
            page,
        }) => {
            await actions.pressFocused('Escape');

            await expect(page.locator('.g-md-link-tooltip-view')).toBeHidden();
            await expect(editor.getBySelectorInContenteditable('a')).toHaveCount(0);
            await expect(editor.getBySelectorInContenteditable('br')).toHaveCount(1);
            await expect(editor.getBySelectorInContenteditable('p')).toHaveText(
                'before word   after',
            );
        });
    });

    test('should insert via toolbar @wysiwyg', async ({browserName, editor, actions, wait}) => {
        test.skip(browserName === 'webkit', 'fillFocused does not work correctly in webkit');

        await editor.clickMainToolbarButton('Link');
        await editor.link.assertFormToBeVisible();

        await wait.timeout(300);
        await actions.fillFocused('gravity-ui.com');
        await actions.pressFocused('Tab', 2);

        await actions.fillFocused('gravity');
        await actions.pressFocused('Tab', 2);

        await actions.pressFocused('Enter');

        await expect(editor.getByTextInContenteditable('gravity-ui.com')).toBeHidden();
        await expect(editor.getByTextInContenteditable('gravity')).toBeVisible();
    });

    test('should insert via command menu @wysiwyg', async ({
        browserName,
        editor,
        actions,
        wait,
    }) => {
        test.skip(browserName === 'webkit', 'fillFocused does not work correctly in webkit');

        await editor.openCommandMenuToolbar('lin');

        const linkMenu = editor.getByTextInCommandMenu('Link').first();
        await wait.visible(linkMenu);

        await linkMenu.click();
        await editor.link.assertFormToBeVisible();

        await wait.timeout(300);
        await actions.fillFocused('gravity-ui.com');
        await actions.pressFocused('Tab', 2);

        await actions.fillFocused('gravity');
        await actions.pressFocused('Tab', 2);

        await actions.pressFocused('Enter');

        await expect(editor.getByTextInContenteditable('gravity-ui.com')).toBeHidden();
        await expect(editor.getByTextInContenteditable('gravity')).toBeVisible();
    });

    test('should insert via toolbar @markup', async ({editor}) => {
        await editor.switchMode('markup');

        await editor.clickMainToolbarButton('Link');

        await expect(editor.getByTextInContenteditable('[link](url "title")')).toBeVisible();
    });

    test.describe('mode switch', () => {
        test('should remain after mode switch @wysiwyg @markup', async ({editor, wait}) => {
            const markup = dd`
                some text

                [gravity](gravity-ui.com)

                text
            `;

            await editor.switchMode('markup');
            await editor.clearContent();
            await editor.fill(markup);
            await wait.timeout();

            await expect(editor.getByTextInContenteditable('some text')).toBeVisible();
            await expect(
                editor.getByTextInContenteditable('[gravity](gravity-ui.com)'),
            ).toBeVisible();

            await editor.switchMode('wysiwyg');
            await wait.timeout(500);

            await expect(editor.getByTextInContenteditable('gravity-ui.com')).toBeHidden();
            await expect(editor.getByTextInContenteditable('gravity')).toBeVisible();
        });
    });

    test.describe('specific', () => {
        test('should open edit popup on link click @wysiwyg', async ({
            editor,
            expectScreenshot,
            wait,
        }) => {
            const markup = dd`
                some text

                [gravity](gravity-ui.com)

                text
            `;

            await editor.switchMode('markup');
            await editor.clearContent();
            await editor.fill(markup);
            await wait.timeout();

            await expect(editor.getByTextInContenteditable('some text')).toBeVisible();
            await expect(
                editor.getByTextInContenteditable('[gravity](gravity-ui.com)'),
            ).toBeVisible();

            await editor.switchMode('wysiwyg');
            await wait.timeout(500);

            await expect(editor.getByTextInContenteditable('gravity-ui.com')).toBeHidden();
            await expect(editor.getByTextInContenteditable('gravity')).toBeVisible();

            await editor.getByTextInContenteditable('gravity').click();

            await expectScreenshot();
        });
    });

    test.describe('closing an existing link popup by clicking outside', () => {
        test.beforeEach(async ({editor, page}) => {
            await editor.fill('[ab](https://example.com)');
            await editor.press('Home');
            await editor.press('ArrowRight');

            await expect(page.getByRole('textbox', {name: 'Link address'})).toBeVisible();
            await expect(page.locator('.playground__pm-selection')).toHaveText(
                /CursorSelection\s*Cursor: 2$/,
            );
        });

        test('should move the cursor to the end of the link when the URL changes @wysiwyg', async ({
            editor,
            page,
        }) => {
            const address = page.getByRole('textbox', {name: 'Link address'});
            await address.fill('https://example.org');
            await page.getByRole('button', {name: 'More actions'}).click();

            await expect(address).toBeHidden();
            await expect(editor.getBySelectorInContenteditable('a')).toHaveAttribute(
                'href',
                'https://example.org',
            );
            await expect(page.locator('.playground__pm-selection')).toHaveText(
                /CursorSelection\s*Cursor: 3$/,
            );
        });

        test('should keep the cursor in place when the URL is unchanged @wysiwyg', async ({
            page,
        }) => {
            await page.getByRole('button', {name: 'More actions'}).click();

            await expect(page.getByRole('textbox', {name: 'Link address'})).toBeHidden();
            await expect(page.locator('.playground__pm-selection')).toHaveText(
                /CursorSelection\s*Cursor: 2$/,
            );
        });
    });

    test('should save new link on outside click when url is filled @wysiwyg', async ({
        browserName,
        editor,
        actions,
        wait,
        expectScreenshot,
        page,
    }) => {
        test.skip(browserName === 'webkit', 'fillFocused does not work correctly in webkit');

        const markupPreview = page.locator('.playground__markup');

        await editor.fill('Lorem ipsum dolor sit amet, \nconsectetur adipiscing elit. \n');
        await wait.timeout(300);

        await actions.pressFocused('ArrowUp');
        await actions.pressFocused('Enter');
        await actions.pressFocused('ArrowUp');
        await expect(markupPreview).toHaveText(
            /Lorem ipsum dolor sit ame\s+t,\s+consectetur adipiscing elit\.\s*/,
        );

        await editor.clickMainToolbarButton('Link');
        await editor.link.assertFormToBeVisible();
        await wait.timeout(300);

        await actions.fillFocused('gravity-ui.com');

        await page.mouse.move(0, 0);
        await wait.tooltipsHidden();
        await expectScreenshot({nameSuffix: 'form-with-url'});

        await page.mouse.click(0, 0);
        await wait.timeout(300);

        await expect(editor.getByTextInContenteditable('gravity-ui.com')).toBeVisible();
    });
});

async function expectTextSelection(page: Page, {from, to}: {from: number; to: number}) {
    // Wait for the editor state, not just the browser selection, before opening the popup.
    await expect(page.locator('.playground__pm-selection')).toHaveText(
        new RegExp(`TextSelection\\s*From: ${from}\\s*To: ${to}`),
    );
}
