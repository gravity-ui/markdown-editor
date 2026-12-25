import {expect, test} from 'playwright/core';

import {NativeExtensionsStories} from './NativeExtensions.helpers';

test.describe('Native extensions', () => {
    test('should use a native action, preview and reopen the edited directive @wysiwyg @markup', async ({
        mount,
        editor,
    }) => {
        await mount(<NativeExtensionsStories.Story />, {width: 960});
        const {nativeExtensions: ui, locators} = editor;
        await ui.button('Connect rating').click();
        const star = locators.contenteditable.getByRole('button', {name: 'Rate 4'});
        await star.click();
        await expect(star).toHaveAttribute('aria-pressed', 'true');
        await ui.button('Save').click();
        await ui.button('Markdown & preview').click();
        await expect(locators.contenteditable).toContainText(
            'Rate this example :rating[4] out of five.',
        );
        await expect(ui.preview).toContainText('★★★★☆');
        await ui.button('Visual').click();
        await ui.button('Rate 1').click();
        await ui.button('Reopen saved').click();
        await expect(star).toHaveAttribute('aria-pressed', 'true');
        await ui.button('Disconnect rating').click();
        await expect(star).toHaveCount(0);
        await expect(locators.contenteditable).toContainText(':rating[4]');
        await ui.button('Connect rating').click();
        await expect(star).toHaveAttribute('aria-pressed', 'true');
    });

    test('should update both modules with the preview open @markup @wysiwyg', async ({
        mount,
        editor,
        page,
    }) => {
        await mount(<NativeExtensionsStories.Story />, {width: 960});
        const {nativeExtensions: ui, locators} = editor;
        await ui.button('Markdown & preview').click();
        await locators.contenteditable.fill('Live :rating[2]');
        await expect(ui.preview).toContainText('Live :rating[2]');
        await ui.button('Connect rating').click();
        await expect(ui.preview).toContainText('Live ★★☆☆☆');
        await ui.button('Edit rating').click();
        const markdown = page.getByLabel('Markdown module');
        const visual = page.getByLabel('Editor module');
        await markdown.fill((await markdown.inputValue()).replace('★', '+'));
        await visual.fill((await visual.inputValue()).replace('Rate ', 'Score '));
        await ui.button('Update rating').click();
        await expect(ui.preview).toContainText('Live ++☆☆☆');
        await ui.button('Visual').click();
        await ui.button('Score 5').click();
        expect(await editor.getValue()).toBe('Live :rating[5]');
        await locators.contenteditable.press('Alt+Shift+r');
        await expect(ui.button('Score 3')).toHaveCount(2);
    });

    test('should edit nested content and keep a second extension running @wysiwyg @markup', async ({
        mount,
        editor,
        page,
    }) => {
        await mount(<NativeExtensionsStories.Story />, {width: 960});
        const {nativeExtensions: ui} = editor;
        await ui.button('panel').click();
        await ui.button('Connect panel').click();
        await ui.button('Insert panel').click();
        await expect(ui.panel.locator('strong')).toHaveText('this text');
        await ui.panel.getByText('this text').click();
        await page.keyboard.press('End');
        await page.keyboard.type(' Updated');
        await ui.button('toggle').click();
        await ui.button('Connect toggle').click();
        await ui.button('Insert toggle').click();
        await ui.button('Disabled').click();
        await expect(ui.button('Enabled')).toBeVisible();
        await ui.button('Disconnect toggle').click();
        await expect(ui.panel).toContainText('Updated');
        await ui.button('Markdown & preview').click();
        await expect(ui.preview).toContainText('Updated');
        expect(await editor.getValue()).toContain('::toggle{state=on}');
        expect(await editor.getValue()).toContain('**this text**');
    });

    test('should load a custom plugin and an editor bundle and reject a bad update @wysiwyg', async ({
        mount,
        editor,
        page,
    }) => {
        const url = 'https://example.org/counter.mjs';
        await page.route(url, (route) =>
            route.fulfill({
                contentType: 'text/javascript',
                headers: {'Access-Control-Allow-Origin': '*'},
                body: `export default function editor(builder, {Plugin}) {
                builder.addNodeSpec('counter', () => ({
                    group: 'inline', inline: true, attrs: {value: {}},
                    toDOM: node => ['kbd', 'Counter ' + node.attrs.value]
                }));
                builder.addMarkdownTokenParserSpec('counter', () => ({
                    type: 'node', name: 'counter', getAttrs: token => ({value: token.content})
                }));
                builder.addNodeSerializerSpec('counter', () => (state, node) => state.write(':count[' + node.attrs.value + ']'));
                builder.addPlugin(() => new Plugin({props: {attributes: {'data-counter': 'on'}}}));
            }`,
            }),
        );
        await mount(<NativeExtensionsStories.Story />, {width: 960});
        const {nativeExtensions: ui, locators} = editor;
        await ui.openModules();
        await page.getByLabel('Extension name').fill('counter');
        await page.getByLabel('Markdown to insert').fill(':count[7]');
        await page.getByLabel('Markdown bundle file').setInputFiles({
            name: 'counter-markdown.js',
            mimeType: 'text/javascript',
            buffer: Buffer.from(`export default function markdown(md, api) {
                md.use(api.directiveParser());
                api.registerInlineDirective(md, 'count', (state, {content}) => {
                    state.push('counter', 'kbd', 0).content = content.raw;
                    return true;
                });
            }`),
        });
        await expect(page.getByLabel('Markdown module')).toHaveValue(/'count'/);
        await page.getByLabel('Editor URL').fill(url);
        await ui.button('Load Editor').click();
        await expect(page.getByLabel('Editor module')).toHaveValue(/data-counter/);
        await expect(locators.contenteditable).not.toHaveAttribute('data-counter', 'on');
        await ui.button('Connect counter').click();
        await ui.button('Insert counter').click();
        await expect(locators.contenteditable).toHaveAttribute('data-counter', 'on');
        await expect(locators.contenteditable).toContainText('Counter 7');
        await page
            .getByLabel('Editor module')
            .fill("export default () => {throw new Error('Invalid extension')}");
        await ui.button('Update counter').click();
        await expect(page.getByRole('alert')).toContainText('Invalid extension');
        await expect(locators.contenteditable).toContainText('Counter 7');
        await ui.button('Disconnect counter').click();
        await expect(locators.contenteditable).not.toHaveAttribute('data-counter', 'on');
        await expect(locators.contenteditable).toContainText(':count[7]');
    });
});
