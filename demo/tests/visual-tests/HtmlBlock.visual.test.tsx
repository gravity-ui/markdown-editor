import {expect} from 'playwright/core';
import {test} from 'playwright/core/extensions/html-block';

import {YFMStories} from './YfmExtensions.helpers';

test('should number HTML lines without saving the block markers @wysiwyg', async ({
    mount,
    htmlBlock,
    editor,
    expectScreenshot,
}) => {
    await mount(<YFMStories.YfmHtmlBlock width={660} initial={'::: html\n<p>Initial</p>\n:::'} />);
    await expect(htmlBlock.paragraph).toHaveText('Initial');
    await htmlBlock.openCode();
    await expect(htmlBlock.code).toBeFocused();
    await htmlBlock.code.fill('<p>First</p>\n<p>Second</p>');
    await expect(htmlBlock.numbers).toHaveText('1\n2\n3\n4');
    await expectScreenshot({component: editor.locators.component});
    await htmlBlock.save.click();
    await expect(htmlBlock.preview.locator('body')).toHaveText('First Second');
});

test('should switch between visual editing and HTML code @wysiwyg', async ({mount, htmlBlock}) => {
    await mount(<YFMStories.YfmHtmlBlock initial={'::: html\n<p>Initial</p>\n:::'} />);
    await expect(htmlBlock.visualMode).toBeChecked();
    await htmlBlock.openCode();
    await htmlBlock.code.fill('<p>Discarded</p>');
    await htmlBlock.cancel.click();
    await expect(htmlBlock.paragraph).toHaveText('Initial');
    await htmlBlock.openCode();
    await htmlBlock.code.fill('<p>Updated</p>');
    await htmlBlock.visualMode.check();
    await expect(htmlBlock.paragraph).toHaveText('Updated');
    await htmlBlock.remove.click();
    await expect(htmlBlock.block).toHaveCount(0);
});

test('should highlight only the hovered HTML element @wysiwyg', async ({
    mount,
    htmlBlock,
    editor,
    expectScreenshot,
}) => {
    await mount(
        <YFMStories.YfmHtmlBlock
            width={660}
            initial={'::: html\n\n<p>First <strong>nested</strong></p>\n<p>Second</p>\n\n:::'}
        />,
    );
    const {paragraph, dialog, code} = htmlBlock;
    const nested = paragraph.locator('strong');
    const before = await paragraph.boundingBox();
    await paragraph.hover();
    await expect(paragraph).toHaveCSS('cursor', 'pointer');
    await expect(paragraph).toHaveCSS('outline-style', 'dashed');
    expect(await paragraph.boundingBox()).toEqual(before);
    await expectScreenshot({component: editor.locators.component, themes: ['light']});

    await nested.hover();
    await expect(nested).toHaveCSS('outline-style', 'dashed');
    await expect(paragraph).toHaveCSS('outline-style', 'none');
    await nested.click();
    await expect(dialog).toHaveAccessibleName('Edit element <strong>');
    await expect(code).toHaveValue('<strong>nested</strong>');
    await code.fill('Discarded');
    await htmlBlock.cancel.click();
    await expect(nested).toHaveText('nested');
    expect(await paragraph.boundingBox()).toEqual(before);
});

test('should edit HTML at the clicked text position @wysiwyg', async ({
    mount,
    htmlBlock,
    editor,
    expectScreenshot,
}) => {
    await mount(
        <YFMStories.YfmHtmlBlock
            width={660}
            initial={
                '::: html\n\n<p title="Greeting">First &amp; second</p>\n<p id="sibling">Unchanged</p>\n\n:::'
            }
        />,
    );
    const {dialog, code, paragraph, save, codeMode} = htmlBlock;
    await htmlBlock.clickText('second');
    await expect(code).toBeFocused();
    await expect(code).toHaveValue('<p title="Greeting">First &amp; second</p>');
    expect(
        await code.evaluate((input: HTMLTextAreaElement) =>
            input.value.slice(input.selectionStart),
        ),
    ).toBe('second</p>');
    await expect(paragraph).toHaveCSS('visibility', 'hidden');
    await expect(save).toBeDisabled();
    await expect(codeMode).toBeDisabled();
    await expect(htmlBlock.cancel).toBeInViewport();
    await expect(save).toBeInViewport();
    await expectScreenshot({component: editor.locators.component, themes: ['light']});
    const sibling = htmlBlock.preview.locator('#sibling');
    const panel = await dialog.boundingBox();
    const next = await sibling.boundingBox();
    if (!panel || !next) throw new Error('Missing editor or following paragraph');
    expect(next.y).toBeGreaterThan(panel.y + panel.height);
    await code.fill('<p>Discarded</p>');
    await code.press('Escape');
    await expect(paragraph).toHaveText('First & second');
    await expect(paragraph).toBeVisible();
    await paragraph.click();
    await code.fill('<p title="Updated">Updated <strong>HTML</strong></p>');
    await code.press('Control+Enter');
    await expect(paragraph).toHaveText('Updated HTML');
    await expect(paragraph).toHaveAttribute('title', 'Updated');
    await expect(paragraph.locator('strong')).toHaveText('HTML');
    await expect(sibling).toHaveText('Unchanged');
    await expect(codeMode).toBeEnabled();
});

test('should edit image attributes in place @wysiwyg', async ({mount, htmlBlock}) => {
    await mount(<YFMStories.YfmHtmlBlock />);
    const {image, dialog, code, save} = htmlBlock;
    await image.click();
    await expect(image).toHaveCSS('visibility', 'hidden');
    await expect(dialog).toHaveAccessibleName('Edit element <img>');
    await expect(code).toBeFocused();
    await expect(code).toHaveValue(/<img /);
    await code.fill((await code.inputValue()).replace('alt="', 'title="Edited image" alt="'));
    await save.click();
    await expect(image).toHaveAttribute('title', 'Edited image');
    await expect(image).toBeVisible();
});

test('should keep HTML editing in place after scrolling on a narrow screen @wysiwyg', async ({
    mount,
    page,
    htmlBlock,
}) => {
    await page.setViewportSize({width: 480, height: 800});
    await mount(
        <YFMStories.YfmHtmlBlock
            initial={
                '::: html\n\n<div style="height:1400px"></div>\n<p>Lower text</p>\n<div style="height:500px"></div>\n\n:::'
            }
        />,
    );
    const {paragraph, dialog, code, save} = htmlBlock;
    await paragraph.scrollIntoViewIfNeeded();
    const before = await paragraph.boundingBox();
    const scrollBefore = await page.evaluate(() => window.scrollY);
    await paragraph.click();
    await expect(code).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scrollBefore);
    const box = await dialog.boundingBox();
    if (!box || !before) throw new Error('Missing editor or paragraph');
    expect(box.y).toBeCloseTo(before.y, 0);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(480);
    await code.fill('<p>Saved after scrolling</p>');
    await save.click();
    await expect(paragraph).toHaveText('Saved after scrolling');
});
