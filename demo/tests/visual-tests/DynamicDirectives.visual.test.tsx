import {expect, test} from 'playwright/core';

import {DynamicDirectivesStories} from './DynamicDirectives.helpers';

test.describe('Dynamic directives', () => {
    test('should edit, preview and reopen a directive @wysiwyg @markup', async ({
        mount,
        editor,
    }) => {
        await mount(<DynamicDirectivesStories.Story />, {width: 960});
        const {directives, locators} = editor;
        await directives.button('Connect rating').click();
        const star = directives.control('rating', '4 stars');
        await star.click();
        await expect(star).toHaveAttribute('aria-pressed', 'true');
        await directives.button('Save').click();
        await directives.button('Markdown & preview').click();
        await expect(locators.contenteditable).toContainText('::ext-rating[4]');
        await expect(star).toBeDisabled();
        await expect(star).toHaveAttribute('aria-pressed', 'true');
        await directives.button('Visual').click();
        await directives.control('rating', '1 star').click();
        await expect(star).toHaveAttribute('aria-pressed', 'false');
        await directives.button('Reopen saved').click();
        await expect(star).toHaveAttribute('aria-pressed', 'true');
        await directives.button('Disconnect rating').click();
        await expect(locators.contenteditable).toContainText('::ext-rating[4]');
    });

    test('should insert a second extension independently @wysiwyg', async ({mount, editor}) => {
        await mount(<DynamicDirectivesStories.Story />, {width: 960});
        const {directives, locators} = editor;
        await directives.button('Connect rating').click();
        await directives.button('toggle').click();
        await directives.button('Connect toggle').click();
        await directives.button('Insert toggle').click();
        await directives.control('toggle', 'Disabled').click();
        await expect(directives.control('toggle', 'Enabled')).toBeVisible();
        await directives.button('Disconnect toggle').click();
        await expect(locators.contenteditable).toContainText('::ext-toggle[on]');
        await expect(directives.control('rating', '3 stars')).toHaveAttribute(
            'aria-pressed',
            'true',
        );
    });

    test('should use custom Markdown and a view bundle from an HTTPS URL @wysiwyg', async ({
        mount,
        editor,
        page,
    }) => {
        const url = 'https://example.org/count.mjs';
        await page.route(url, (route) =>
            route.fulfill({
                contentType: 'text/javascript',
                headers: {'Access-Control-Allow-Origin': '*'},
                body: `export default function render({root, value, change}) {
                const button = document.createElement('button');
                button.textContent = 'Count ' + value;
                button.onclick = () => change(value + 1);
                root.append(button);
            }`,
            }),
        );
        await mount(<DynamicDirectivesStories.Story />, {width: 960});
        const {directives, locators} = editor;
        await directives.openCode();
        await page.getByLabel('Directive name').fill('count');
        await page.getByLabel('Initial value').fill('x7');
        await page
            .getByLabel('Markdown module')
            .fill(
                "export const parse = body => Number(body.slice(1)); export const serialize = n => 'x' + n;",
            );
        await page.getByLabel('View bundle URL').fill(url);
        await directives.button('Connect count').click();
        await directives.button('Insert count').click();
        await directives.control('count', 'Count 7').click();
        await expect(directives.control('count', 'Count 8')).toBeVisible();
        await directives.button('Disconnect count').click();
        await expect(locators.contenteditable).toContainText('::ext-count[x8]');
    });

    test('should keep the block when its Markdown module fails @wysiwyg', async ({
        mount,
        editor,
        page,
    }) => {
        await mount(<DynamicDirectivesStories.Story />, {width: 960});
        const {directives, locators} = editor;
        await directives.openCode();
        await page
            .getByLabel('Markdown module')
            .fill("export function parse() { throw new Error('Cannot read score'); }");
        await directives.button('Connect rating').click();
        await expect(locators.contenteditable).toContainText('Cannot read score');
        await directives.button('Disconnect rating').click();
        await expect(locators.contenteditable).toContainText('::ext-rating[3]');
    });

    test('should load an isolated module from a file @wysiwyg', async ({mount, editor, page}) => {
        await mount(<DynamicDirectivesStories.Story />, {width: 960});
        const {directives} = editor;
        await directives.openCode();
        await page.getByLabel('View bundle file').setInputFiles({
            name: 'view.mjs',
            mimeType: 'text/javascript',
            buffer: Buffer.from(`export default function render({root, value}) {
                const button = document.createElement('button');
                try { parent.document.body; } catch { button.textContent = 'Isolated ' + value; }
                root.append(button);
            }`),
        });
        await expect(page.getByLabel('View module')).toHaveValue(/Isolated/);
        await directives.button('Connect rating').click();
        await expect(directives.control('rating', 'Isolated 3')).toBeVisible();
    });
});
