import {expect} from 'playwright/core';
import {test} from 'playwright/core/extensions/html-block';

import {YFMStories} from './YfmExtensions.helpers';

test('should number HTML lines without saving the block markers @wysiwyg', async ({
    mount,
    htmlBlock,
    expectScreenshot,
}) => {
    await mount(<YFMStories.YfmHtmlBlock width={660} initial={'::: html\n<p>Initial</p>\n:::'} />);
    await expect(htmlBlock.paragraph).toHaveText('Initial');
    await htmlBlock.openCode();
    await expect(htmlBlock.code).toHaveValue('<p>Initial</p>');
    await expect(htmlBlock.numbers).toHaveText(['1', '2', '3']);
    await htmlBlock.numbers.first().click();
    await expect(htmlBlock.code).toBeFocused();
    await htmlBlock.marker.click();
    await expect(htmlBlock.code).toBeFocused();
    await htmlBlock.code.fill(
        '<p title="A long line of HTML that extends beyond the visible width of the editor">First</p>\n<p>Second</p>',
    );
    await expect(htmlBlock.numbers).toHaveText(['1', '2\n3', '4']);
    await expect(htmlBlock.toolbar).toBeVisible();
    await expectScreenshot();
    await htmlBlock.save.click();
    await expect(htmlBlock.toolbar).toBeHidden();
    await expect(htmlBlock.preview.locator('body')).toHaveText('First Second');
});

test('should scroll long HTML lines until wrapping is enabled @wysiwyg', async ({
    mount,
    htmlBlock,
}) => {
    await mount(<YFMStories.YfmHtmlBlock width={480} initial={'::: html\n<p>Initial</p>\n:::'} />);
    await htmlBlock.openCode();
    const {code, wrapping, lineNumbers, numbers} = htmlBlock;
    const value = `<p>${'a'.repeat(150)}</p>\n<p>End</p>`;
    const fitsInput = () =>
        code.evaluate(
            (el) => el.scrollHeight === el.clientHeight && el.scrollWidth === el.clientWidth,
        );
    await code.fill(value);
    expect(await fitsInput()).toBe(true);
    expect(await htmlBlock.scrollRight()).toBeGreaterThan(0);
    await code.press('Control+Home');
    await code.press('End');
    await expect(wrapping).toHaveAttribute('aria-pressed', 'false');
    await wrapping.click();
    await expect(wrapping).toHaveAttribute('aria-pressed', 'true');
    await expect(code).toBeFocused();
    expect(await htmlBlock.scrollRight()).toBe(0);
    expect(await fitsInput()).toBe(true);
    await expect(numbers).toHaveText(['1', '2', '3', '4']);
    const [markerTop, firstTop, secondTop] = await numbers.evaluateAll((items) =>
        items.map((item) => item.getBoundingClientRect().top),
    );
    expect(secondTop - firstTop).toBeGreaterThan(firstTop - markerTop);
    await lineNumbers.click();
    await expect(numbers).toHaveCount(0);
    await expect(lineNumbers).toHaveAttribute('aria-pressed', 'false');
    await wrapping.click();
    await expect.poll(() => htmlBlock.source.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    expect(await code.evaluate((input: HTMLTextAreaElement) => input.selectionStart)).toBe(
        value.indexOf('\n'),
    );
    await lineNumbers.click();
    await expect(numbers).toHaveText(['1', '2\n3', '4']);
    await expect(code).toHaveValue(value);
    await code.press('Escape');
    await expect(htmlBlock.toolbar).toBeHidden();
    await code.click();
    await expect(htmlBlock.toolbar).toBeVisible();
    await htmlBlock.cancel.click();
    await expect(htmlBlock.preview.locator('body')).toHaveText('Initial');
});

test('should show wrapped HTML line numbers in the first frame after a scroll jump @wysiwyg', async ({
    mount,
    htmlBlock,
}) => {
    const value = '<p>First</p>' + '\n'.repeat(999) + '<p>Last</p>';
    await mount(<YFMStories.YfmHtmlBlock width={480} initial={`::: html\n${value}\n:::`} />);
    await htmlBlock.openCode();
    await htmlBlock.wrapping.click();
    expect(await htmlBlock.numbers.count()).toBeLessThan(1000);
    expect(await htmlBlock.jumpTo('end')).toBe('1001');
    expect(await htmlBlock.jumpTo('start')).toBe('2');
});

test('should keep all HTML editable when there are too many lines to number @wysiwyg', async ({
    mount,
    htmlBlock,
}) => {
    const value = '<p>First</p>' + '\n'.repeat(4999) + '<p>Last</p>';
    await mount(<YFMStories.YfmHtmlBlock width={480} initial={`::: html\n${value}\n:::`} />);
    await htmlBlock.openCode();
    const {code, numbers, lineNumbers, save, source} = htmlBlock;
    await expect(lineNumbers).toBeEnabled();
    await expect(numbers.last()).toHaveText('5002');
    expect(await numbers.count()).toBeLessThan(100);
    const height = await source.evaluate((el) => el.clientHeight);
    await code.press('Control+End');
    await code.press('Enter');
    await expect(lineNumbers).toBeDisabled();
    expect(await source.evaluate((el) => el.clientHeight)).toBe(height);
    await expect(numbers).toHaveCount(0);
    await expect(code).toHaveValue(value + '\n');
    await code.press('Control+Home');
    await code.press('1');
    await save.click();
    await expect(htmlBlock.preview.locator('body')).toHaveText('1First Last');
    await htmlBlock.openCode();
    await expect(code).toHaveValue('1' + value + '\n');
});

test('should keep pending HTML changes when closing with autosave enabled @wysiwyg', async ({
    mount,
    htmlBlock,
}) => {
    await mount(
        <YFMStories.YfmHtmlBlock
            initial={'::: html\n<p>Initial</p>\n:::'}
            storyAdditionalControls={{
                yfmHtmlBlockAutoSaveEnabled: true,
                yfmHtmlBlockAutoSaveDelay: 5000,
            }}
        />,
    );
    await htmlBlock.openCode();
    await htmlBlock.code.fill('<p>Updated</p>');
    await htmlBlock.close.click();
    await expect(htmlBlock.preview.locator('body')).toHaveText('Updated');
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
    await expect(editor.locators.contenteditable).toBeFocused();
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

test('should copy unsaved HTML from the toolbar @wysiwyg', async ({mount, htmlBlock, helpers}) => {
    await mount(<YFMStories.YfmHtmlBlock initial={'::: html\n<p>Initial</p>\n:::'} />);
    await htmlBlock.openCode();
    await htmlBlock.code.fill('<p>Updated</p>');
    await htmlBlock.copy.click();
    await expect
        .poll(async () => (await helpers.getClipboardData())['text/plain'])
        .toBe('<p>Updated</p>');
});

test('should undo removing the HTML block @wysiwyg', async ({mount, page, htmlBlock}) => {
    await mount(<YFMStories.YfmHtmlBlock initial={'::: html\n<p>Initial</p>\n:::'} />);
    await htmlBlock.openCode();
    await htmlBlock.remove.click();
    await expect(htmlBlock.block).toBeHidden();
    await expect(htmlBlock.toolbar).toBeHidden();
    await page.keyboard.press('ControlOrMeta+z');
    await expect(htmlBlock.block).toBeVisible();
});
