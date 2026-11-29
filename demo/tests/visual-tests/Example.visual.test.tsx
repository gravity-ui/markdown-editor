import {expect} from 'playwright/core';
import {test} from 'playwright/core/extensions/example';

import {paragraph} from '../../src/stories/example/content';

import {ExampleStories} from './Example.helpers';

test('should preserve an edited example across modes @wysiwyg @markup', async ({
    mount,
    editor,
    example,
    page,
    expectScreenshot,
}) => {
    await mount(<ExampleStories.Example width={520} initial={paragraph} />);
    await editor.focus();
    await editor.clickMainToolbarButton('Insert example');
    await editor.pressSequentially('First line');
    await expect(example.label).toHaveText('Editing example');
    await editor.press('ArrowUp');
    await expect(example.label).toHaveText('Example');
    await expect(example.body).toHaveText('First line');
    await editor.switchMode('markup');
    await expect(editor.locators.contenteditable).toContainText('::example First line');
    await editor.switchMode('wysiwyg');
    await expect(example.body).toHaveText('First line');
    await editor.blur();
    await page.mouse.move(0, 0);
    await expectScreenshot({component: editor.locators.component});
});

test('should render an example inserted in markup @markup @wysiwyg', async ({
    mount,
    editor,
    example,
}) => {
    await mount(<ExampleStories.Markup width={900} initial={paragraph} />);
    await editor.focus();
    await editor.clickMainToolbarButton('Insert example');
    await editor.press('Shift+ArrowLeft', 'Example text'.length);
    await editor.pressSequentially('Second line');
    await editor.switchPreview('visible');
    await expect(example.previewBody).toHaveText('Second line');
    await editor.switchMode('wysiwyg');
    await expect(example.body).toHaveText('Second line');
    await expect(example.body).toHaveCSS('font-style', 'italic');
});

test('should insert an example with the configured shortcut @wysiwyg', async ({
    mount,
    editor,
    example,
}) => {
    await mount(<ExampleStories.Example initial={paragraph} />);
    await editor.focus();
    await editor.press('Control+Alt+e');
    await expect(example.body).toHaveText('Example text');
    await expect(example.label).toHaveText('Editing example');
});
