import {expect, test} from 'playwright/core';

import {NativeExtensionsStories} from './NativeExtensions.helpers';

test.describe('Native extensions', () => {
    test.beforeEach(async ({mount}) => {
        await mount(<NativeExtensionsStories.Story />, {width: 960});
    });

    test('should undo and redo across removal and preview the result @wysiwyg @markup', async ({
        editor,
    }) => {
        const {contenteditable, previewContent} = editor.locators;
        await editor.getButton('Connect rating').click();
        const star = contenteditable.getByRole('button', {name: 'Rate 4'});
        await star.click();
        await expect(star).toHaveAttribute('aria-pressed', 'true');
        await editor.getButton('Disconnect rating').click();
        await expect(star).toHaveCount(0);
        await contenteditable.press('ControlOrMeta+z');
        await expect(contenteditable).toContainText(':rating[3]');
        await editor.getButton('Connect rating').click();
        await contenteditable.press('ControlOrMeta+Shift+z');
        await expect(star).toHaveAttribute('aria-pressed', 'true');
        await editor.getButton('Save').click();
        await editor.getButton('Markdown & preview').click();
        await expect(contenteditable).toContainText('Rate this example :rating[4] out of five.');
        await expect(previewContent).toContainText('★★★★☆');
        await editor.getButton('Visual').click();
        await editor.getButton('Rate 1').click();
        await editor.getButton('Reopen saved').click();
        await expect(star).toHaveAttribute('aria-pressed', 'true');
    });

    test('should update both modules with the preview open @markup @wysiwyg', async ({
        editor,
        page,
    }) => {
        const {contenteditable, previewContent} = editor.locators;
        await editor.getButton('Markdown & preview').click();
        await contenteditable.fill('Live :rating[2]');
        await expect(previewContent).toContainText('Live :rating[2]');
        await editor.getButton('Connect rating').click();
        await expect(previewContent).toContainText('Live ★★☆☆☆');
        await page.getByText('Edit modules or load a bundle').click();
        const markdown = page.getByLabel('Markdown module');
        const visual = page.getByLabel('Editor module');
        await markdown.fill((await markdown.inputValue()).replace('★', '+'));
        await visual.fill((await visual.inputValue()).replace('Rate ', 'Score '));
        await editor.getButton('Update rating').click();
        await expect(previewContent).toContainText('Live ++☆☆☆');
        await editor.getButton('Visual').click();
        await editor.getButton('Score 5').click();
        expect(await editor.getValue()).toBe('Live :rating[5]');
        await contenteditable.press('Alt+Shift+r');
        await expect(editor.getButton('Score 3')).toHaveCount(2);
    });

    test('should keep nested edits when another extension is removed @wysiwyg @markup', async ({
        editor,
        page,
    }) => {
        const panel = editor.getBySelectorInContenteditable('aside');
        await editor.getButton('panel').click();
        await editor.getButton('Connect panel').click();
        await editor.getButton('Insert panel').click();
        await expect(panel.locator('strong')).toHaveText('this text');
        await panel.getByText('this text').click();
        await page.keyboard.press('End');
        await page.keyboard.type(' Updated');
        await editor.getButton('rating').click();
        await editor.getButton('Connect rating').click();
        await editor.getButton('Insert rating').click();
        await panel.getByRole('button', {name: 'Rate 5'}).click();
        await editor.getButton('toggle').click();
        await editor.getButton('Connect toggle').click();
        await editor.getButton('Insert toggle').click();
        await editor.getButton('Disabled').click();
        await expect(editor.getButton('Enabled')).toBeVisible();
        await editor.getButton('Disconnect toggle').click();
        await expect(panel).toContainText('Updated');
        await editor.getButton('Markdown & preview').click();
        await expect(editor.locators.previewContent).toContainText('Updated');
        await expect(editor.locators.previewContent.locator('aside')).toContainText('★★★★★');
        expect(await editor.getValue()).toContain('::toggle{state=on}');
        expect(await editor.getValue()).toContain('**this text**');
    });

    test('should load a file and an HTTPS bundle and reject a bad update @wysiwyg', async ({
        editor,
        page,
    }) => {
        const url = 'https://example.org/label.mjs';
        await page.route(url, (route) =>
            route.fulfill({
                headers: {'Access-Control-Allow-Origin': '*'},
                body: `export default (builder, {Plugin}) => builder.addPlugin(() =>
                    new Plugin({props: {attributes: {'data-label': 'on'}}}))`,
            }),
        );
        const {contenteditable} = editor.locators;
        await page.getByText('Edit modules or load a bundle').click();
        await page.getByLabel('Extension name').fill('label');
        await page.getByLabel('Markdown bundle file').setInputFiles({
            name: 'label.js',
            mimeType: 'text/javascript',
            buffer: Buffer.from(`export default md => md.core.ruler.before('block', 'label',
                state => {state.src = state.src.replace(':rating[3]', 'Good')})`),
        });
        await expect(page.getByLabel('Markdown module')).toHaveValue(/Good/);
        await page.getByLabel('Editor URL').fill(url);
        await editor.getButton('Load Editor').click();
        await expect(page.getByLabel('Editor module')).toHaveValue(/data-label/);
        await expect(contenteditable).not.toHaveAttribute('data-label', 'on');
        await editor.getButton('Connect label').click();
        await expect(contenteditable).toHaveAttribute('data-label', 'on');
        await expect(contenteditable).toContainText('Good');
        await page.getByLabel('Editor module').fill('export default 42');
        await editor.getButton('Update label').click();
        await expect(page.getByRole('alert')).toContainText('default function');
        await expect(contenteditable).toContainText('Good');
        await editor.getButton('Disconnect label').click();
        await expect(contenteditable).not.toHaveAttribute('data-label', 'on');
        await expect(contenteditable).toContainText(':rating[3]');
    });
});
