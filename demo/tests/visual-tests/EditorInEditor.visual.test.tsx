import {expect, test} from 'playwright/core';

import {EditorInEditor} from '../../src/stories/editor-in-editor/EditorInEditor';
import {initialContent} from '../../src/stories/editor-in-editor/content';

test('should keep focus and save nested edits across modes @wysiwyg @markup', async ({
    mount,
    page,
}) => {
    await mount(<EditorInEditor initial={initialContent} />);
    const inner = page.locator('.ProseMirror .ProseMirror');
    await inner.getByText('Edit this paragraph in the nested editor.').click();
    await page.keyboard.press('End');
    await page.keyboard.type(' Saved.');
    await expect(inner).toBeFocused();
    await page.evaluate(() => window.mdEditor?.setEditorMode('markup'));
    const expected = initialContent.replace(
        'in the nested editor.',
        'in the nested editor. Saved.',
    );
    expect(await page.evaluate(() => window.mdEditor?.getValue())).toBe(expected);
    await page.evaluate(() => window.mdEditor?.setEditorMode('wysiwyg'));
    await expect(inner.getByText('Edit this paragraph in the nested editor. Saved.')).toBeVisible();
});

test('should insert an independent nested editor from the markup toolbar @markup @wysiwyg', async ({
    mount,
    page,
}) => {
    await mount(<EditorInEditor initial={initialContent} mode="markup" />, {width: 900});
    await page.locator('.cm-content').press('Control+End');
    await page.getByRole('button', {name: 'Insert nested editor'}).click();
    await page.evaluate(() => window.mdEditor?.setEditorMode('wysiwyg'));
    const nested = page.locator('.ProseMirror .ProseMirror');
    await expect(nested).toHaveCount(2);
    await nested.last().click();
    await page.keyboard.type('Independent');
    await expect(nested.last()).toBeFocused();
    await expect(nested.first()).toContainText('A second paragraph');
    await expect(nested.first()).not.toContainText('Independent');
    expect(await page.evaluate(() => window.mdEditor?.getValue())).toContain(
        '```editor-in-editor\nIndependent\n```',
    );
});
