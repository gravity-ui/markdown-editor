import dd from 'ts-dedent';

import {expect, test} from 'playwright/core';

import {TabFocusModeEditor} from './TabFocusMode.helpers';

const codeTarget = 'const codeTarget = true;';
const targets = ['List target', 'Markdown table target', 'YFM table target', codeTarget];
const markup = dd`
    - First list item
    - List target

    | First column | Second column |
    | --- | --- |
    | Markdown table target | Other cell |

    #|
    || YFM table target | Other YFM cell ||
    |#

    \`\`\`js
    ${codeTarget}
    \`\`\`
`;

test.describe('Tab focus mode', () => {
    test('should move focus without changing structured content @wysiwyg', async ({
        mount,
        page,
        editor,
        wait,
    }) => {
        await mount(<TabFocusModeEditor mode="wysiwyg" markup={markup} />);
        // Language definitions must be ready before opening the code block toolbar.
        await wait.visible(editor.getBySelectorInContenteditable('pre [class*="hljs-"]').first());
        const before = page.getByRole('button', {name: 'Before editor', exact: true});
        const after = page.getByRole('button', {name: 'After editor', exact: true});
        for (const text of targets) {
            let next = after;
            if (text === 'Markdown table target') next = editor.locators.tableCellMenuButton;
            if (text === codeTarget) next = editor.codeBlock.languageSelector;
            await test.step(text, () => editor.assertTabFocusNavigation(text, before, next));
        }

        const original = await editor.getValue();
        await editor.setTabFocusMode('indent');
        await editor.focusText('List target');
        await page.keyboard.press('Tab');

        await expect(editor.locators.contenteditable).toBeFocused();
        await expect(editor.getBySelectorInContenteditable('li li')).toHaveText('List target');
        expect(await editor.getValue()).not.toBe(original);

        await page.keyboard.press('Shift+Tab');

        await expect(editor.locators.contenteditable).toBeFocused();
        expect(await editor.getValue()).toBe(original);
    });

    test('should move focus without changing structured content @markup', async ({
        mount,
        page,
        editor,
    }) => {
        await mount(<TabFocusModeEditor mode="markup" markup={markup} />);
        const before = page.getByRole('button', {name: 'Before editor', exact: true});
        const after = page.getByRole('button', {name: 'After editor', exact: true});
        for (const text of targets) {
            await test.step(text, () => editor.assertTabFocusNavigation(text, before, after));
        }

        await editor.setTabFocusMode('indent');
        await editor.focusText(codeTarget);
        await page.keyboard.press('Tab');

        await expect(editor.locators.contenteditable).toBeFocused();
        const indented = await editor.getValue();
        expect(indented).toContain(`\t${codeTarget}`);

        await page.keyboard.press('Shift+Tab');

        await expect(editor.locators.contenteditable).toBeFocused();
        expect(await editor.getValue()).not.toBe(indented);
    });
});
