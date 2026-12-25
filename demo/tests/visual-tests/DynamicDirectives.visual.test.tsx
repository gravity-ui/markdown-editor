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
        await expect(locators.contenteditable).toContainText(
            'Rate this example :rating[4] out of five.',
        );
        await expect(star).toBeDisabled();
        await expect(star).toHaveAttribute('aria-pressed', 'true');
        await directives.button('Visual').click();
        await directives.control('rating', '1 star').click();
        await expect(star).toHaveAttribute('aria-pressed', 'false');
        await directives.button('Reopen saved').click();
        await expect(star).toHaveAttribute('aria-pressed', 'true');
        await directives.button('Disconnect rating').click();
        await expect(locators.contenteditable).toContainText(
            'Rate this example :rating[4] out of five.',
        );
    });

    test('should edit a multiline poll and preserve its header and choices @wysiwyg @markup', async ({
        mount,
        editor,
    }) => {
        await mount(<DynamicDirectivesStories.Story />, {width: 960});
        const {directives, locators} = editor;
        await directives.button('poll').click();
        await directives.button('Connect poll').click();
        const tea = directives.control('poll', 'Tea');
        await tea.click();
        await expect(tea).toHaveAttribute('aria-pressed', 'true');
        await directives.control('poll', 'Coffee').click();
        await expect(directives.control('poll', 'Coffee')).toHaveAttribute('aria-pressed', 'true');
        await directives.button('Markdown & preview').click();
        await expect(locators.contenteditable).toContainText(
            ':::poll[Choose your drinks]{multiple=true}',
        );
        await expect(locators.contenteditable).toContainText('- [x] Tea');
        await expect(locators.contenteditable).toContainText('- [x] Coffee');
        await expect(tea).toBeDisabled();
        await directives.button('Visual').click();
        await expect(tea).toHaveAttribute('aria-pressed', 'true');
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
        await expect(locators.contenteditable).toContainText('::toggle{state=on}');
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
        await page.getByLabel('Initial Markdown').fill('::count{start=7}');
        await page
            .getByLabel('Markdown module')
            .fill(
                "export const parse = source => Number(source.match(/start=(\\d+)/)[1]); export const serialize = n => '::count{start=' + n + '}';",
            );
        await page.getByLabel('View bundle URL').fill(url);
        await directives.button('Connect count').click();
        await directives.button('Insert count').click();
        await directives.control('count', 'Count 7').click();
        await expect(directives.control('count', 'Count 8')).toBeVisible();
        await directives.button('Disconnect count').click();
        await expect(locators.contenteditable).toContainText('::count{start=8}');
    });

    test('should update a running module and reject changes to surrounding text @wysiwyg', async ({
        mount,
        editor,
        page,
    }) => {
        await mount(<DynamicDirectivesStories.Story />, {width: 960});
        const {directives, locators} = editor;
        await directives.button('Connect rating').click();
        await directives.control('rating', '2 stars').click();
        await expect(directives.control('rating', '2 stars')).toHaveAttribute(
            'aria-pressed',
            'true',
        );
        await directives.button('Edit rating').click();
        await page.getByLabel('Markdown bundle file').setInputFiles({
            name: 'rating.mjs',
            mimeType: 'text/javascript',
            buffer: Buffer.from(`export const parse = (_, {label}) => Number(label) + 1;
                export const serialize = () => ':rating[5] extra text';`),
        });
        await expect(page.getByLabel('Markdown module')).toHaveValue(/extra text/);
        await directives.button('Update rating').click();
        await expect(directives.control('rating', '3 stars')).toHaveAttribute(
            'aria-pressed',
            'true',
        );
        await directives.control('rating', '5 stars').click();
        await expect(locators.contenteditable).toContainText('Expected one directive');
        await directives.button('Disconnect rating').click();
        await expect(locators.contenteditable).toContainText(
            'Rate this example :rating[2] out of five.',
        );
    });

    test('should keep the directive when its Markdown module fails @wysiwyg', async ({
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
        await expect(locators.contenteditable).toContainText(':rating[3]');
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
