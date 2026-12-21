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
    await htmlBlock.openCode();
    await htmlBlock.numbers.first().click();
    await expect(htmlBlock.code).toBeFocused();
    await htmlBlock.marker.click();
    await expect(htmlBlock.code).toBeFocused();
    await htmlBlock.code.fill(
        '<p title="A long line of HTML that extends beyond the visible width of the editor">First</p>\n<p>Second</p>',
    );
    await expect(htmlBlock.numbers).toHaveText(['1', '2', '3', '4']);
    await expect(htmlBlock.toolbar).toBeVisible();
    await expectScreenshot({component: editor.locators.component});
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
    await expect(wrapping).toHaveAttribute('aria-pressed', 'false');
    await wrapping.click();
    await expect(wrapping).toHaveAttribute('aria-pressed', 'true');
    await expect(code).toBeFocused();
    expect(await htmlBlock.scrollRight()).toBe(0);
    expect(await fitsInput()).toBe(true);
    await expect(numbers).toHaveText(['1', '2', '3', '4']);
    const firstHeight = await numbers.nth(1).evaluate((el) => el.clientHeight);
    const lastHeight = await numbers.nth(2).evaluate((el) => el.clientHeight);
    expect(firstHeight).toBeGreaterThan(lastHeight);
    await lineNumbers.click();
    await expect(numbers).toHaveCount(0);
    await expect(lineNumbers).toHaveAttribute('aria-pressed', 'false');
    await wrapping.click();
    expect(await htmlBlock.scrollRight()).toBeGreaterThan(0);
    await lineNumbers.click();
    await expect(numbers).toHaveText(['1', '2', '3', '4']);
    await expect(code).toHaveValue(value);
    await code.press('Escape');
    await expect(htmlBlock.toolbar).toBeHidden();
    await code.click();
    await expect(htmlBlock.toolbar).toBeVisible();
    await htmlBlock.cancel.click();
    await expect(htmlBlock.preview.locator('body')).toHaveText('Initial');
});

test('should keep all HTML editable when there are too many lines to number @wysiwyg', async ({
    mount,
    htmlBlock,
}) => {
    const value = '<p>First</p>' + '\n'.repeat(5000) + '<p>Last</p>';
    await mount(<YFMStories.YfmHtmlBlock width={480} initial={`::: html\n${value}\n:::`} />);
    await htmlBlock.openCode();
    const {code, numbers, lineNumbers, save} = htmlBlock;
    await expect(lineNumbers).toBeDisabled();
    await expect(numbers).toHaveCount(0);
    await expect(code).toHaveValue(value + '\n');
    await code.press('Control+Home');
    await code.press('1');
    await save.click();
    await expect(htmlBlock.preview.locator('body')).toHaveText('1First Last');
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
