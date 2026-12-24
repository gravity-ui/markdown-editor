import {expect} from 'playwright/core';
import {test} from 'playwright/core/extensions/html-block';

import {YFMStories} from './YfmExtensions.helpers';

test('should number HTML lines without saving the block markers @wysiwyg', async ({
    mount,
    htmlBlock,
    expectScreenshot,
}) => {
    await mount(<YFMStories.YfmHtmlBlock width={660} initial={'::: html\n<p>Initial</p>\n:::'} />);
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

test('should copy unsaved HTML from the toolbar @wysiwyg', async ({mount, htmlBlock, helpers}) => {
    await mount(<YFMStories.YfmHtmlBlock initial={'::: html\n<p>Initial</p>\n:::'} />);
    await htmlBlock.openCode();
    await htmlBlock.code.fill('<p>Updated</p>');
    await htmlBlock.copy.click();
    await expect
        .poll(async () => (await helpers.getClipboardData())['text/plain'])
        .toBe('<p>Updated</p>');
});

test('should undo removing the HTML block from the toolbar @wysiwyg', async ({
    mount,
    page,
    htmlBlock,
}) => {
    await mount(<YFMStories.YfmHtmlBlock initial={'::: html\n<p>Initial</p>\n:::'} />);
    await htmlBlock.openCode();
    await htmlBlock.remove.click();
    await expect(htmlBlock.block).toBeHidden();
    await expect(htmlBlock.toolbar).toBeHidden();
    await page.keyboard.press('ControlOrMeta+z');
    await expect(htmlBlock.block).toBeVisible();
});
