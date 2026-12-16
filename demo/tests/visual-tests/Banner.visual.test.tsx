import type {CSSProperties} from 'react';

import type {Page} from '@playwright/test';

import {expect} from 'playwright/core';
import {test} from 'playwright/core/extensions/banner';

import {BannerStories} from './Banner.helpers';

const bannerMarkup = (height: string, width: string) =>
    `:::banner{height="${height}" width="${width}"}\n:::`;

// The layout story shows four filled banners; most tests need one empty banner.
const emptyBanner = ':::banner{height="s" width="m"}\n\n:::\n\nAfter';

const filledBanner = [
    ':::banner{height="s" width="m"}',
    '::banner-title[Team portal]',
    ':::banner-content\nRead the guide.\n:::',
    ':::banner-actions\n:button[Open]{view="action" color="blue"}\n:::',
    ':::',
    'After',
].join('\n\n');

const imageBanner =
    ':::banner\n\n::banner-title[Team portal]\n\n::banner-image[Abstract illustration](/assets/banner-image.webp)\n\n:::';

// Host sizes keep the screenshots small; the default sizes are checked in 'should apply default sizes'.
const smallSizes = {
    '--g-md-banner-plugin-height-s': '40px',
    '--g-md-banner-plugin-height-m': '60px',
    '--g-md-banner-plugin-height-l': '80px',
    '--g-md-banner-plugin-width-s': '120px',
    '--g-md-banner-plugin-width-m': '180px',
    '--g-md-banner-plugin-width-l': '240px',
} as CSSProperties;

// A native key moves the cursor before the editor reads the new selection.
const waitForCursorAt = (page: Page, edge: 'start' | 'end') =>
    expect
        .poll(() =>
            page.evaluate((atEnd) => {
                // @ts-expect-error Internal view is available in the demo.
                const {$head} = window.mdEditor?._wysiwygView?.state.selection ?? {};
                return (
                    $head?.parent.isTextblock &&
                    $head.parentOffset === (atEnd ? $head.parent.content.size : 0)
                );
            }, edge === 'end'),
        )
        .toBe(true);

const onePixelPng = {
    name: 'team.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
        'base64',
    ),
};

const panelOffsets = `:root {
    --g-md-banner-settings-top-offset: 52px;
    --g-md-banner-settings-right-offset: 12px;
    --g-md-banner-settings-bottom-offset: 12px;
}`;

const panelScreenshotOptions = {
    rootStyle: {padding: 0},
    hidePlaygroundBlocks: true,
    styles: panelOffsets,
};

const dimensions = [
    ['s', 'm'],
    ['s', 's'],
    ['m', 'l'],
    ['s', 'full'],
];

test.describe('Banner', () => {
    test('should apply default sizes @wysiwyg', async ({mount, page, banner}) => {
        const defaultDimensions = [...dimensions, ['l', 'm'], ['auto', 'm']];
        await mount(
            <BannerStories.Banner
                width={1280}
                initial={`${defaultDimensions.map(([height, width]) => bannerMarkup(height, width)).join('\n\n')}\n\nAfter`}
            />,
        );
        const column = await page.locator('.ProseMirror > p').boundingBox();
        const sizes = await banner.blocks.evaluateAll((elements) =>
            elements.map((element) => {
                const {width, height} = element.getBoundingClientRect();
                return [width, height];
            }),
        );
        expect(sizes).toEqual([
            [900, 236],
            [740, 236],
            [1200, 300],
            [column?.width, 236],
            [900, 420],
            [900, 236],
        ]);
    });

    test('should keep the banner spacing when the page styles headings @wysiwyg', async ({
        mount,
        page,
        banner,
    }) => {
        await mount(<BannerStories.Banner initial={imageBanner} />, {
            styles: '.ProseMirror h2:first-child { margin-top: 16px; }',
        });
        await expect(banner.title).toHaveCSS('margin-top', '0px');
        await expect(banner.title).toHaveCSS('margin-bottom', '0px');

        await page.addStyleTag({
            content:
                ':root { --g-md-banner-plugin-padding: 24px; --g-md-banner-title-plugin-margin-block: 6px 12px; }',
        });
        await expect(banner.blocks).toHaveCSS('padding', '24px');
        await expect(banner.title).toHaveCSS('margin-top', '6px');
        await expect(banner.title).toHaveCSS('margin-bottom', '0px');
    });

    test('should fit long text to the selected banner height @wysiwyg', async ({
        mount,
        banner,
        wait,
    }) => {
        const text = 'One shared space for the team. '.repeat(50).trim();
        const initial = `:::banner\n\n::banner-title[${text}]\n\n:::banner-content\n## News\n\n${text}\n:::\n\n:::`;
        await mount(<BannerStories.Banner width={660} initial={initial} />);
        await banner.openSettings();
        await expect(banner.height).toHaveText('Auto');
        const naturalHeight = await banner.blocks.evaluate((node) => node.clientHeight);
        const fullContentHeight = await banner.content.evaluate((node) => node.clientHeight);
        expect(naturalHeight).toBeGreaterThan(420);

        for (const [size, height] of [
            ['S', 236],
            ['M', 300],
            ['L', 420],
        ] as const) {
            await banner.select(banner.height, size);
            await expect(banner.blocks).toHaveCSS('height', `${height}px`);
            await expect(banner.title.first()).toHaveCSS('overflow-y', 'hidden');
            await expect(banner.content).toHaveCSS('overflow-y', 'auto');
            expect(await banner.content.evaluate((node) => node.clientHeight)).toBeLessThan(
                fullContentHeight,
            );
        }
        await banner.select(banner.height, 'Auto');
        await wait.markupPreview(':::banner{height="auto" width="m"}');
        await expect(banner.blocks).toHaveCSS('height', `${naturalHeight}px`);
        await expect(banner.content).toHaveCSS('overflow', 'visible');
        await expect(banner.title.first()).toHaveText(text);
        await expect(banner.content).toContainText(text);
    });

    test('should copy the whole banner title as text @wysiwyg', async ({
        mount,
        banner,
        editor,
        page,
    }) => {
        await mount(<BannerStories.Banner initial={filledBanner} />);
        await banner.title.click();
        await editor.press('ControlOrMeta+a');
        const data = await editor.dispatchClipboardEvent('copy');
        expect(data['text/plain']).toBe('Team portal');

        await editor.press('End');
        await waitForCursorAt(page, 'end');
        await editor.paste(data);
        await expect(banner.title).toHaveText('Team portalTeam portal');
        expect(data['text/yfm']).toBe('Team portal');
    });

    test('should scroll overflowing text in fixed banners with and without a description @wysiwyg', async ({
        mount,
        editor,
        banner,
        page,
        expectScreenshot,
    }) => {
        const title = `::banner-title[${'Product announcements and upcoming events for the whole team. '.repeat(6).trim()}]`;
        const content = `:::banner-content\nFirst paragraph.\n\nA short second line.\n\n${'Read about the latest changes and share your feedback. '.repeat(8).trim()}\n:::`;
        const actions = ':::banner-actions\n:button[Read more]{view="action" color="blue"}\n:::';
        const start = ':::banner{height="s" bg-color="blue-light"}';
        const initial = [start, title, content, actions, ':::', start, title, ':::'].join('\n\n');
        await page.setViewportSize({width: 600, height: 720});
        await mount(<BannerStories.Banner width={520} initial={initial} />);
        await banner.hideToolbar();
        await expect(banner.content).toContainText('A short second line.');
        await expectScreenshot({component: editor.locators.component, themes: ['light']});

        for (const part of [banner.content, banner.title.last()]) {
            const offset = await part.evaluate((node) => {
                node.scrollTo(0, node.scrollHeight);
                return node.scrollTop;
            });
            expect(offset).toBeGreaterThan(0);
            await part.click({position: {x: 8, y: 12}});
            await page.keyboard.type('!');
            await expect(part).toContainText('!');
        }

        const firstTitle = banner.title.first();
        await firstTitle.click();
        await editor.press('End');
        await page.keyboard.type('!');
        await expect(firstTitle).toHaveText(/!$/);
        expect(await firstTitle.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);

        await page.setViewportSize({width: 599, height: 720});
        expect(await firstTitle.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
    });

    test('should not scroll short text in a fixed banner @wysiwyg', async ({mount, banner}) => {
        await mount(<BannerStories.Banner width={520} initial={filledBanner} />);
        for (const part of [banner.title, banner.content]) {
            expect(await part.evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0);
        }
    });

    for (const part of ['title', 'content'] as const) {
        test(`should select the banner ${part} with the mouse after clicking the background @wysiwyg`, async ({
            mount,
            page,
            banner,
        }) => {
            await mount(<BannerStories.Banner initial={`Before\n\n${filledBanner}`} />);
            await banner.blocks.click({position: {x: 10, y: 10}});
            const text = banner[part];
            const expected = await text.innerText();
            await text.dragTo(text, {
                sourcePosition: {x: 1, y: 10},
                targetPosition: {x: 200, y: 10},
            });
            expect(await page.evaluate(() => getSelection()?.toString())).toBe(expected);
        });
    }

    test('should change the banner title size and color @wysiwyg', async ({
        mount,
        page,
        banner,
        expectScreenshot,
    }) => {
        await page.setViewportSize({width: 980, height: 590});
        await mount(
            <BannerStories.Banner
                width={900}
                initial={`:::banner{width="full" bg-image="/assets/banner-background.webp" bg-theme="light"}

::banner-title[Team portal]{size="3"}

::banner-image[Abstract illustration](/assets/banner-image.webp)

:::`}
            />,
        );

        await banner.title.click();
        await expect(banner.titleSizeButton).toHaveText('Heading 3');
        await page.keyboard.press('Tab');
        await expect(banner.titleSizeButton).toBeFocused();
        await page.keyboard.press('Enter');
        await banner.titleSize(1).click();
        await expect(banner.title).toHaveAttribute('data-size', '1');
        await expect(banner.titleSizeButton).toHaveText('Heading 1');

        await banner.titleColorButton.click();
        await banner.textColor('Blue').click();

        await expect(banner.title).toHaveAttribute('data-color', 'blue');
        await expect(
            page.getByText('::banner-title[Team portal]{size="1" color="blue"}'),
        ).toBeVisible();

        await banner.titleColorButton.click();
        await expect(banner.textColor('Blue')).toBeVisible();
        await page.mouse.move(0, 0);
        await expectScreenshot();

        await banner.textColor('Default').click();
        await expect(banner.title).not.toHaveAttribute('data-color');
    });

    test('should keep the command menu closed in the banner actions @wysiwyg', async ({
        mount,
        page,
        editor,
        banner,
    }) => {
        await mount(
            <BannerStories.Banner
                width={660}
                initial={':::banner\n:::banner-actions\n:button[Open]\n:::\n:::'}
            />,
        );
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await page.keyboard.type('/');
        await expect(banner.actions).toHaveText('Open');
        await expect(editor.locators.toolbars.commandMenu).toBeHidden();
    });

    test('should color the banner description text @wysiwyg', async ({
        mount,
        page,
        banner,
        expectScreenshot,
    }) => {
        await page.setViewportSize({width: 980, height: 640});
        await mount(
            <BannerStories.Banner
                width={900}
                initial={`:::banner{width="full" bg-image="/assets/banner-background.webp" bg-theme="light"}

::banner-title[Team portal]

:::banner-content
Read the **guide** and open the [portal](/portal).
:::

::banner-image[Abstract illustration](/assets/banner-image.webp)

:::`}
            />,
            {hidePlaygroundBlocks: true},
        );

        // The description has no color and no toolbar of its own: a text selection opens
        // the selection menu, and the color is a mark on the selected text.
        await banner.content.getByText('Read the').click();
        await expect(banner.toolbar).toBeVisible();
        await page.keyboard.press('Home');
        for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+ArrowRight');
        // The editor reads the selection after the key presses; wait for the whole word.
        await expect
            .poll(() => page.evaluate(() => window.getSelection()?.toString()))
            .toBe('Read');
        await expect(banner.selectionColorButton).toBeVisible();
        await banner.selectionColorButton.click();
        await banner.textColor('Green').click();

        const colored = banner.content.locator('.yfm-colorify--green');
        await expect(colored).toHaveText('Read');
        await expect(banner.content).not.toHaveAttribute('data-color');
        await expect(page.getByText('{green}(Read) the **guide**')).toBeVisible();

        await banner.selectionColorButton.click();
        await expect(banner.textColor('Green')).toBeVisible();
        await page.mouse.move(0, 0);
        // The selection toolbar reaches past the left edge of the editor.
        await expectScreenshot({fullPage: true});

        await banner.textColor('Default').click();
        await expect(colored).toHaveCount(0);
    });

    test('should remove the banner image and upload a new one @wysiwyg', async ({
        mount,
        page,
        banner,
        expectScreenshot,
    }) => {
        // The upload of the story takes up to 3 s on top of two screenshots.
        test.slow();
        await page.setViewportSize({width: 980, height: 760});
        await mount(
            <BannerStories.Banner
                width={900}
                initial={`:::banner{width="full" bg-color="yellow-light"}

::banner-title[Team portal]

::banner-image[Abstract illustration](/assets/banner-image.webp)

:::`}
            />,
        );

        // A selected image shows only its delete button.
        await banner.images.click();
        await expect(banner.imageRemoveButton).toBeVisible();
        await expect(banner.toolbar).toBeHidden();
        await expect(banner.titleSizeButton).toBeHidden();
        await expectScreenshot({nameSuffix: 'remove', themes: ['light']});

        await banner.imageRemoveButton.click();
        await expect(banner.images).toHaveCount(0);
        await expect(page.getByText('::banner-image[Abstract illustration]()')).toBeVisible();

        await banner.imagePlaceholder.click();
        await expect(
            banner.imagePopup.getByRole('tab', {name: 'Upload from device'}),
        ).toBeVisible();
        await page.mouse.move(0, 0);
        await expectScreenshot({nameSuffix: 'upload'});

        await banner.imagePopup.locator('input[type="file"]').setInputFiles(onePixelPng);
        await expect(banner.images).toHaveAttribute('src', /^blob:/, {timeout: 10_000});
        await expect(banner.imagePopup).toBeHidden();
        await expect(page.getByText('::banner-image[Abstract illustration](blob:')).toBeVisible();
    });

    test('should insert via toolbar @wysiwyg', async ({mount, editor, banner}) => {
        await mount(<BannerStories.Banner width={660} initial="" />);
        await editor.focus();
        await editor.clickMainToolbarButton('Banner');
        await expect(banner.blocks).toHaveCount(1);
    });

    test('should insert via toolbar @markup', async ({mount, page, editor}) => {
        await mount(<BannerStories.Banner mode="markup" width={660} initial="" />);
        await editor.focus();
        await editor.clickMainToolbarButton('Banner');
        await expect
            .poll(() => page.evaluate(() => window.mdEditor?.getValue()))
            .toMatch(
                /:::banner\{height="\w+" width="\w+"\}\n\n::banner-title\[.+\]\n\n:::banner-content\n.+\n:::\n\n:::banner-actions\n:button\[.+\]\{view="action" color="blue"\}\n:::\n\n::banner-image\[\]\(\)\n\n:::/,
            );
    });

    test('should render dimensions @wysiwyg', async ({mount, editor, banner, expectScreenshot}) => {
        await mount(
            <div style={smallSizes}>
                <BannerStories.Banner
                    width={300}
                    initial={dimensions
                        .map(([height, width]) => bannerMarkup(height, width))
                        .join('\n\n')}
                />
            </div>,
        );
        await expect(banner.blocks).toHaveCount(4);
        await banner.hideToolbar();
        await expectScreenshot({component: editor.locators.component, themes: ['light']});
    });

    test('should constrain each width to a narrow column @wysiwyg', async ({
        mount,
        editor,
        banner,
        expectScreenshot,
    }) => {
        await mount(
            <div style={smallSizes}>
                <BannerStories.Banner
                    width={160}
                    initial={['s', 'm', 'l', 'full']
                        .map((width) => bannerMarkup('s', width))
                        .join('\n\n')}
                />
            </div>,
        );
        await expect(banner.blocks).toHaveCount(4);
        const widths = await banner.blocks.evaluateAll((elements) =>
            elements.map((element) => element.getBoundingClientRect().width),
        );
        const [small, medium, large, full] = widths;
        expect(small).toBe(120);
        expect([medium, large]).toEqual([full, full]);
        expect(full).toBeLessThan(180);
        await banner.hideToolbar();
        await expectScreenshot({component: editor.locators.component, themes: ['light']});
    });

    test('should keep a blurred background inside a narrow column @wysiwyg', async ({
        mount,
        banner,
    }) => {
        await mount(
            <BannerStories.Banner
                width={300}
                initial={
                    ':::banner{height="s" width="full" bg-image="https://example.com/banner.png" bg-image-blur="true"}\n:::'
                }
            />,
        );
        await expect(banner.blocks).toHaveCount(1);
        const overflow = await banner.blocks.evaluate((element) => {
            const parent = element.parentElement;
            return parent ? parent.scrollWidth - parent.clientWidth : null;
        });
        expect(overflow).toBe(0);
    });

    test('should show the toolbar when the cursor is in the block @wysiwyg', async ({
        mount,
        editor,
        banner,
        expectScreenshot,
    }) => {
        await mount(
            <BannerStories.Banner width={660} initial={`${bannerMarkup('s', 's')}\n\nAfter`} />,
        );
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await expect(banner.toolbar).toBeVisible();
        await expectScreenshot({component: editor.locators.component});
    });

    test('should change dimensions in the settings panel @wysiwyg', async ({
        mount,
        page,
        editor,
        banner,
        wait,
        expectScreenshot,
    }) => {
        await page.setViewportSize({width: 660, height: 660});
        await mount(
            <BannerStories.Banner width={660} initial={`${bannerMarkup('s', 's')}\n\nAfter`} />,
            panelScreenshotOptions,
        );
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await banner.openSettings();
        await expect(banner.height).toBeFocused();
        await banner.setExpandedSections();
        await expectScreenshot();

        await banner.height.click();
        await expect(banner.options).toHaveText(['Auto', 'S', 'M', 'L']);
        await page.keyboard.press('Escape');
        await expect(banner.options).toHaveCount(0);
        await expect(banner.settings).toBeVisible();
        await banner.select(banner.height, 'M');
        await expect(banner.blocks).toHaveClass(/g-md-banner-plugin_height_m/);
        await wait.markupPreview(':::banner{height="m" width="s"}');

        await banner.width.click();
        await expect(banner.options).toHaveText(['S', 'M', 'L', 'Full width']);
        await expectScreenshot({nameSuffix: 'width list'});
        await banner.option('M').click();
        await expect(banner.blocks).toHaveClass(/g-md-banner-plugin_width_m/);

        await banner.closeButton.click();
        await expect(banner.settings).toBeHidden();
        await expect(banner.settingsButton).toBeFocused();
    });

    test('should close the settings on a second click of the settings button @wysiwyg', async ({
        mount,
        editor,
        banner,
    }) => {
        await mount(
            <BannerStories.Banner width={660} initial={`${bannerMarkup('s', 's')}\n\nAfter`} />,
        );
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await banner.openSettings();
        await banner.settingsButton.click();
        await expect(banner.settings).toBeHidden();
    });

    test('should respect the host insets and scroll the settings in a short viewport @wysiwyg', async ({
        mount,
        page,
        editor,
        banner,
    }) => {
        await page.setViewportSize({width: 700, height: 600});
        await mount(
            <BannerStories.Banner width={660} initial={`${bannerMarkup('s', 's')}\n\nAfter`} />,
        );
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await banner.openSettings();
        await expect.poll(() => banner.settingsInsets()).toEqual({top: 8, right: 8, bottom: 8});
        await page.addStyleTag({content: panelOffsets});
        await page.setViewportSize({width: 1440, height: 800});
        await expect.poll(() => banner.settingsInsets()).toEqual({top: 60, right: 20, bottom: 20});
        await page.setViewportSize({width: 700, height: 200});
        await expect.poll(() => banner.settingsInsets()).toEqual({top: 60, right: 20, bottom: 20});
        await expect(banner.closeButton).toBeInViewport({ratio: 1});
        await banner.background.scrollIntoViewIfNeeded();
        await expect(banner.background).toBeInViewport({ratio: 1});
    });

    test('should keep the settings at the viewport edge when the banner moves @wysiwyg', async ({
        mount,
        page,
        editor,
        banner,
    }) => {
        await page.setViewportSize({width: 1280, height: 600});
        await mount(
            <BannerStories.Banner width={660} initial={`${bannerMarkup('s', 's')}\n\nAfter`} />,
            {rootStyle: {minHeight: 1400}},
        );
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await banner.openSettings();
        const insets = {top: 8, right: 8, bottom: 8};
        await expect.poll(() => banner.settingsInsets()).toEqual(insets);
        await banner.select(banner.width, 'Full width');
        await page.evaluate(() => window.scrollTo(0, 160));
        await expect.poll(() => banner.settingsInsets()).toEqual(insets);
        await page.setViewportSize({width: 1024, height: 1000});
        await expect.poll(() => banner.settingsInsets()).toMatchObject({top: 8, right: 8});
        await expect
            .poll(() =>
                banner.settings.evaluate((panel) => panel.scrollHeight - panel.clientHeight),
            )
            .toBe(0);
        await expect(banner.background).toBeInViewport({ratio: 1});
    });

    test('should show all settings sections @wysiwyg', async ({
        mount,
        page,
        editor,
        banner,
        expectScreenshot,
    }) => {
        await page.setViewportSize({width: 740, height: 980});
        await mount(<BannerStories.Banner width={660} initial={filledBanner} />);
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await banner.openSettings();
        await expect(banner.toggle('Title')).toBeChecked();
        await expect(banner.toggle('Description')).toBeChecked();
        await expect(banner.toggle('Button 1')).toBeChecked();
        await expect(banner.toggle('Button 2')).not.toBeChecked();
        await expect(banner.toggle('Button 2')).toBeEnabled();
        await expect(banner.toggle('Button 3')).not.toBeChecked();
        await expect(banner.toggle('Button 3')).toBeEnabled();
        await expect(banner.toggle('Image')).not.toBeChecked();
        await expect(banner.alignment('Vertically', 'Top')).toBeChecked();
        await expect(banner.alignment('Horizontally', 'Left')).toBeChecked();
        for (const section of ['Text', 'Buttons', 'Image and background']) {
            await banner.setExpandedSections(section);
            await expectScreenshot({
                component: banner.settings,
                nameSuffix: section.toLowerCase(),
                themes: ['light'],
            });
        }
    });

    test('should apply all six alignment settings @wysiwyg', async ({mount, banner}) => {
        await mount(<BannerStories.Banner initial={filledBanner} />);
        await banner.openSettings();
        await expect(banner.height).toBeFocused();
        for (const [axis, value, data, css] of [
            ['Vertically', 'Center', 'center', {'align-content': 'center'}],
            ['Vertically', 'Bottom', 'bottom', {'align-content': 'end'}],
            ['Vertically', 'Top', '', {'align-content': 'start'}],
            ['Horizontally', 'Center', 'center', {'text-align': 'center'}],
            ['Horizontally', 'Right', 'end', {'text-align': 'start', 'justify-content': 'end'}],
            ['Horizontally', 'Left', '', {'text-align': 'start', 'justify-content': 'normal'}],
        ] as const) {
            const radio = banner.alignment(axis, value);
            await radio.press('Space');
            await expect(radio).toBeChecked();
            for (const [name, cssValue] of Object.entries(css)) {
                await expect(banner.blocks).toHaveCSS(name, cssValue);
            }
            const attr = axis === 'Vertically' ? 'data-valign' : 'data-halign';
            if (data) {
                await expect(banner.blocks).toHaveAttribute(attr, data);
            } else {
                await expect(banner.blocks).not.toHaveAttribute(attr, /.+/);
            }
        }
    });

    test('should turn the parts of the banner on and off @wysiwyg', async ({
        mount,
        page,
        editor,
        banner,
    }) => {
        await page.setViewportSize({width: 740, height: 980});
        await mount(<BannerStories.Banner width={660} initial={emptyBanner} />);
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await banner.openSettings();
        const markup = () => page.evaluate(() => window.mdEditor?.getValue() ?? '');

        await expect(banner.toggle('Title')).not.toBeChecked();
        await banner.clickToggle('Title');
        await expect(banner.toggle('Title')).toBeChecked();
        await expect.poll(markup).toContain('::banner-title[Banner title]');
        await banner.clickToggle('Description');
        await expect(banner.toggle('Description')).toBeChecked();
        await expect.poll(markup).toContain(':::banner-content');

        // Each switch turns its own button on and off; the other buttons stay in place.
        await banner.clickToggle('Button 1');
        await expect(banner.toggle('Button 1')).toBeChecked();
        await banner.toggle('Button 3').press('Space');
        await expect(banner.toggle('Button 3')).toBeChecked();
        await expect(banner.toggle('Button 2')).not.toBeChecked();
        await expect
            .poll(markup)
            .toContain(
                ':button[Button]{view="action" color="blue"} :button[Button]{view="flat" color="standard"}',
            );
        await banner.clickToggle('Button 1');
        await expect(banner.toggle('Button 1')).not.toBeChecked();
        await expect(banner.toggle('Button 3')).toBeChecked();
        await expect.poll(markup).not.toContain('view="action"');
        await banner.clickToggle('Button 3');
        await expect(banner.toggle('Button 3')).not.toBeChecked();
        await expect.poll(markup).not.toContain(':button');

        await banner.clickToggle('Image');
        await expect(banner.toggle('Image')).toBeChecked();
        await expect.poll(markup).toContain('::banner-image[]()');
        await banner.clickToggle('Image');
        await expect(banner.toggle('Image')).not.toBeChecked();
        await expect.poll(markup).not.toContain('::banner-image');

        await banner.clickToggle('Description');
        await expect(banner.toggle('Description')).not.toBeChecked();
        await expect.poll(markup).not.toContain(':::banner-content');
        await expect(banner.settings).toBeVisible();
        const initial = await markup();

        await expect(banner.background).toHaveAccessibleName('Background No background');
        await banner.background.click();
        // Until the popup takes focus, the settings panel handles Escape.
        await expect(banner.backgroundTab('Fill')).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(banner.backgroundPopup).toBeHidden();
        await expect(banner.settings).toBeVisible();
        expect(await markup()).toBe(initial);

        await banner.section('Text').click();
        await expect(banner.toggle('Title')).toBeHidden();
        await expect(banner.section('Text')).toHaveAttribute('aria-expanded', 'false');
        await banner.section('Text').press('Enter');
        await expect(banner.section('Text')).toHaveAttribute('aria-expanded', 'true');

        await banner.select(banner.height, 'M');
        await expect(banner.blocks).toHaveClass(/g-md-banner-plugin_height_m/);
        await banner.section('Buttons').click();
        await banner.section('Image and background').click();
        await banner.setExpandedSections('Text');

        await banner.closeButton.click();
        await banner.openSettings();
        await expect(banner.section('Buttons')).toHaveAttribute('aria-expanded', 'true');
        await expect(banner.section('Image and background')).toHaveAttribute(
            'aria-expanded',
            'true',
        );
        await expect(banner.height).toHaveText('M');
    });

    test('should bring back the text of a part @wysiwyg', async ({mount, page, editor, banner}) => {
        await page.setViewportSize({width: 740, height: 980});
        await mount(<BannerStories.Banner width={660} initial={filledBanner} />);
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await banner.openSettings();
        const markup = () => page.evaluate(() => window.mdEditor?.getValue() ?? '');

        await banner.clickToggle('Description');
        await expect(banner.toggle('Description')).not.toBeChecked();
        await expect.poll(markup).not.toContain('Read the guide.');
        await banner.clickToggle('Description');
        await expect(banner.toggle('Description')).toBeChecked();
        await expect.poll(markup).toContain('Read the guide.');
        await expect(banner.settings).toBeVisible();
    });

    for (const key of ['Backspace', 'Delete']) {
        test(`should remove the picture, then the selected banner image on ${key} @wysiwyg`, async ({
            mount,
            page,
            editor,
            banner,
        }) => {
            await mount(<BannerStories.Banner initial={imageBanner} />);
            const markup = () => page.evaluate(() => window.mdEditor?.getValue() ?? '');
            await banner.images.click();
            await editor.press(key);
            await expect(banner.images).toHaveCount(0);
            await expect(banner.imagePlaceholder).toBeVisible();
            await expect.poll(markup).toContain('::banner-image[Abstract illustration]()');
            await editor.press(key);
            await expect(banner.imagePlaceholder).toHaveCount(0);
            await expect.poll(markup).not.toContain('::banner-image');
            await expect.poll(markup).toContain('::banner-title[Team portal]');
        });
    }

    test('should select the banner on Delete before it and remove it on the next Delete @wysiwyg', async ({
        mount,
        page,
        editor,
        banner,
    }) => {
        await mount(<BannerStories.Banner initial={`Before\n\n${filledBanner}`} />);
        // A click in the middle of the line puts the cursor after the word.
        await editor.locators.contenteditable.getByText('Before').click();
        await waitForCursorAt(page, 'end');
        await editor.press('Delete');
        await expect(banner.blocks.locator('.pm-node-selected').first()).toBeVisible();
        await editor.press('Delete');
        await expect(banner.blocks).toHaveCount(0);
        await expect(editor.locators.contenteditable).toHaveText('BeforeAfter');
    });

    for (const key of ['ArrowRight', 'ArrowDown']) {
        test(`should leave the banner from a selected image on ${key} @wysiwyg`, async ({
            mount,
            page,
            banner,
        }) => {
            await mount(<BannerStories.Banner initial={imageBanner} />);
            await banner.images.click();
            await page.keyboard.press(key);
            await expect(page.locator('.ProseMirror > .g-md-gapcursor')).toBeVisible();
            await expect(banner.blocks.locator('.g-md-gapcursor')).toHaveCount(0);
        });
    }

    for (const key of ['ArrowUp', 'ArrowLeft', 'Word+ArrowLeft']) {
        test(`should leave the first banner on ${key} @wysiwyg`, async ({mount, page, editor}) => {
            const description = ':::banner-content\nGuide\n:::';
            await mount(
                <BannerStories.Banner
                    initial={`:::banner{height="s" width="m"}\n\n${description}\n\n:::\n\nAfter`}
                />,
            );
            const word = await page.evaluate(() =>
                /Mac|iPhone|iPad/.test(navigator.platform) ? 'Alt' : 'Control',
            );
            await editor.locators.contenteditable
                .getByText('Guide')
                .click({position: {x: 1, y: 1}});
            await waitForCursorAt(page, 'start');
            await editor.press(key.replace('Word', word));
            await expect(page.locator('.ProseMirror > .g-md-gapcursor')).toBeVisible();
        });
    }

    test('should upload and replace a background image without nested tabs @wysiwyg', async ({
        mount,
        editor,
        banner,
    }) => {
        await mount(<BannerStories.Banner width={660} initial={emptyBanner} />);
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await banner.openSettings();
        await banner.background.click();
        await banner.backgroundTab('Image').click();

        const popup = banner.backgroundPopup;
        const upload = popup.getByRole('button', {name: 'Upload', exact: true});
        await expect(popup.getByRole('tablist')).toHaveCount(1);
        await expect(popup.getByRole('button', {name: 'Cancel'})).toBeHidden();
        await expect(popup.getByText('JPEG, GIF or PNG, up to 2 MB')).toBeVisible();
        await expect(upload).toBeVisible();
        await popup.locator('input[type="file"]').setInputFiles(onePixelPng);
        await popup.getByRole('button', {name: 'Replace file'}).click();
        await expect(upload).toBeFocused();
    });

    test('should use the theme radius or the host override for the background palette @wysiwyg', async ({
        mount,
        page,
        editor,
        banner,
    }) => {
        await mount(<BannerStories.Banner width={660} initial={emptyBanner} />);
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await banner.openSettings();
        await banner.background.click();

        const swatch = banner.backgroundSwatch('Gray 20%');
        await expect(swatch).toHaveCSS('border-radius', '3px');
        await page.addStyleTag({
            content: ':root { --g-md-banner-settings-swatch-border-radius: 4px; }',
        });
        await expect(swatch).toHaveCSS('border-radius', '4px');
    });

    test('should select a background fill with arrow keys @wysiwyg', async ({
        mount,
        editor,
        banner,
    }) => {
        await mount(<BannerStories.Banner width={660} initial={emptyBanner} />);
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await banner.openSettings();
        await banner.background.click();
        // The popup focuses the tab after it opens and would take the focus from the swatch.
        await expect(banner.backgroundTab('Fill')).toBeFocused();

        await banner.backgroundSwatch('Gray 20%').press('ArrowRight');
        await expect(banner.backgroundSwatch('Green 20%')).toBeFocused();
        await expect(banner.backgroundSwatch('Green 20%')).toBeChecked();
        await expect(banner.blocks).toHaveAttribute('data-bg-color', 'green-light');

        await banner.backgroundSwatch('Green 20%').press('ArrowDown');
        await expect(banner.backgroundSwatch('Green 50%')).toBeFocused();
        await expect(banner.backgroundSwatch('Green 50%')).toBeChecked();
        await expect(banner.blocks).toHaveAttribute('data-bg-color', 'green-medium');
    });

    test('should select the settings text with the mouse @wysiwyg', async ({
        mount,
        page,
        editor,
        banner,
    }) => {
        await mount(
            <BannerStories.Banner width={660} initial={`${bannerMarkup('s', 's')}\n\nAfter`} />,
        );
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await banner.openSettings();

        for (const text of ['Banner settings', 'Height', 'Width']) {
            const box = await banner.settings.getByText(text, {exact: true}).boundingBox();
            if (!box) throw new Error(`"${text}" is not rendered`);
            const y = box.y + box.height / 2;
            await page.mouse.move(box.x + 1, y);
            await page.mouse.down();
            await page.mouse.move(box.x + box.width - 2, y, {steps: 5});
            await page.mouse.up();
            expect(await page.evaluate(() => getSelection()?.toString().trim())).toBe(text);
        }
    });

    test('should close the settings and preserve edits when switching modes @wysiwyg @markup', async ({
        mount,
        page,
        editor,
        banner,
    }) => {
        await mount(
            <BannerStories.Banner
                mode="markup"
                width={660}
                initial={':::banner{width="s"}\nKeep **text**\n:::'}
            />,
        );
        await editor.switchMode('wysiwyg');
        await expect(banner.blocks.locator('strong')).toHaveText('text');
        await banner.blocks.locator('p').click();
        await editor.press('End');
        await editor.pressSequentially(' edited');
        await banner.openSettings();
        await banner.select(banner.height, 'L');
        await editor.switchMode('markup');
        await expect(banner.settings).toBeHidden();
        const markup = await page.evaluate(() => window.mdEditor?.getValue());
        expect(markup).toContain(':::banner{height="l" width="s"}');
        expect(markup).toContain('edited');
        await editor.switchMode('wysiwyg');
        await expect(banner.blocks.locator('p')).toHaveText('Keep text edited');
        await expect(banner.blocks.locator('strong')).toContainText('text');
        await expect(banner.blocks).toHaveClass(/g-md-banner-plugin_height_l/);
        await expect(banner.settings).toBeHidden();
    });

    test('should support keyboard controls and return focus to the settings button @wysiwyg', async ({
        mount,
        page,
        editor,
        banner,
    }) => {
        await mount(
            <BannerStories.Banner width={660} initial={`${bannerMarkup('s', 's')}\n\nAfter`} />,
        );
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await editor.press('Tab');
        await expect(banner.settingsButton).toBeFocused();
        await banner.settingsButton.press('Enter');
        await expect(banner.height).toBeFocused();
        await banner.height.press('Escape');
        await expect(banner.settings).toBeHidden();
        await expect(banner.settingsButton).toBeFocused();

        await banner.settingsButton.press('Enter');
        await expect(banner.height).toBeFocused();
        await banner.height.press('Shift+Tab');
        await expect(banner.closeButton).toBeFocused();
        await banner.closeButton.press('Enter');
        await expect(banner.settings).toBeHidden();
        await expect(banner.settingsButton).toBeFocused();

        await editor.press('Shift+Tab');
        await expect(banner.removeButton).toBeFocused();
        await banner.removeButton.press('Enter');
        await expect(banner.blocks).toHaveCount(0);
        await expect(page.locator('.ProseMirror')).toBeFocused();
        await editor.press('ControlOrMeta+z');
        await expect(banner.blocks).toHaveCount(1);
    });
});

const layoutTitle = '::banner-title[Team portal]{size="2"}';
const layoutContent =
    ':::banner-content\nRead the **guide** and open the [portal](/portal).\n\nAsk the team in the chat.\n:::';
const layoutButtonList = [
    ':button[Open](/portal){view="action" color="standard"}',
    ':button[Guide](/guide){view="normal" color="gray"}',
    ':button[Chat](/chat){view="flat" color="standard"}',
];
const layoutActions = (buttons: string[]) => `:::banner-actions\n${buttons.join(' ')}\n:::`;
const layoutButtons = layoutActions(layoutButtonList);
const layoutTwoButtons = layoutActions([
    ':button[Go](/portal)',
    ':button[Read more](/guide){view="normal"}',
]);
const layoutImage = '::banner-image[Abstract illustration](/assets/banner-image.webp)';

const layoutFill = 'bg-color="yellow-light"';
const layoutBackground = 'bg-image="/assets/banner-background.webp"';
const layoutBlur = `${layoutBackground} bg-image-blur="true"`;
const layoutAll = [layoutTitle, layoutContent, layoutButtons, layoutImage];

type LayoutCase = [name: string, attrs: string, parts: string[], theme: 'light' | 'dark' | 'both'];

// The scenarios add one part at a time: in the light theme on a fill, then on a background image;
// the full banner is also checked in the dark theme, with the page theme and with a fixed one.
// Each non-default alignment gets a light screenshot of the text, buttons and image;
// the horizontal ones also without the image.
const layoutCases: LayoutCase[] = [
    ['the title on a fill', layoutFill, [layoutTitle], 'light'],
    ['the title and the description on a fill', layoutFill, [layoutTitle, layoutContent], 'light'],
    [
        'the title, the description and the buttons on a fill',
        layoutFill,
        [layoutTitle, layoutContent, layoutButtons],
        'light',
    ],
    ['all parts on a fill', layoutFill, layoutAll, 'light'],
    [
        'the title, the description and the buttons on a background image',
        layoutBackground,
        [layoutTitle, layoutContent, layoutButtons],
        'light',
    ],
    [
        'the title, the description and the buttons on a blurred background image',
        layoutBlur,
        [layoutTitle, layoutContent, layoutButtons],
        'light',
    ],
    ['all parts on a blurred background image', layoutBlur, layoutAll, 'light'],
    ['all parts on a blurred background image in the dark theme', layoutBlur, layoutAll, 'dark'],
    [
        'all parts on a blurred background image with a fixed light theme in the dark theme',
        `${layoutBlur} bg-theme="light"`,
        layoutAll,
        'dark',
    ],
    [
        'the text, buttons and image centered vertically',
        `${layoutFill} valign="center"`,
        layoutAll,
        'light',
    ],
    [
        'the text, buttons and image aligned to the bottom',
        `${layoutFill} valign="bottom"`,
        layoutAll,
        'light',
    ],
    [
        'the text and buttons centered horizontally with the image hidden',
        `${layoutFill} halign="center"`,
        layoutAll,
        'light',
    ],
    [
        'the text, buttons and image aligned to the right',
        `${layoutFill} halign="end"`,
        layoutAll,
        'light',
    ],
    [
        'the text and buttons aligned to the right',
        `${layoutFill} halign="end"`,
        [layoutTitle, layoutContent, layoutButtons],
        'light',
    ],
];

const mobileText = [
    '::banner-title[Getting started with the team portal]',
    ':::banner-content\nRead our guide to the main tools and find out where to ask questions.\n:::',
];
const mobileSingleAction = [
    layoutTitle,
    ':::banner-content\nRead the guide.\n:::',
    layoutActions(layoutButtonList.slice(0, 1)),
];
const mobileLongButtons = layoutActions([
    layoutButtonList[0],
    ':button[Read the full guide for new team members](/guide){view="normal"}',
]);
const mobileImageAttrs = 'width="s" height="s" valign="bottom" bg-color="blue-light"';
const mobileImageParts = [...mobileText, layoutTwoButtons, layoutImage];

// The editor adds another 4 px on each side, leaving a 343 px banner on a 375 px screen.
const mobileEditorWidth = 351;
const mobileEditorOptions = {rootStyle: {padding: 12}};

// The paragraphs make it visible when a banner overlaps the rest of the page.
const withSurroundingText = (block: string) => `Welcome to the team.\n\n${block}\n\nNext steps`;

const mobileLayoutCases: LayoutCase[] = [
    ['the image and two equal buttons at height S', mobileImageAttrs, mobileImageParts, 'light'],
    [
        'the image above the text and three buttons in a column',
        `width="s" height="s" valign="bottom" ${layoutFill}`,
        [...mobileText, layoutButtons, layoutImage],
        'light',
    ],
    [
        'two buttons in a row on a background image',
        `width="m" ${layoutBackground}`,
        [layoutTitle, layoutContent, layoutTwoButtons],
        'light',
    ],
    [
        'a centered text on a background image',
        `width="m" height="s" halign="center" valign="center" ${layoutBackground}`,
        [...mobileText, layoutButtons],
        'light',
    ],
    [
        'the right side of the background image with end alignment',
        `width="m" halign="end" ${layoutBackground}`,
        mobileSingleAction,
        'light',
    ],
    [
        'a full-width block on a background image',
        layoutBackground,
        [...mobileText, mobileLongButtons],
        'light',
    ],
    ['a full-width button without a background', 'halign="end"', mobileSingleAction, 'both'],
];

function testLayouts(cases: LayoutCase[], screen: 'desktop' | 'mobile') {
    const mobile = screen === 'mobile';
    for (const [name, attrs, parts, theme] of cases) {
        test(`should show ${name} @wysiwyg`, async ({
            mount,
            page,
            editor,
            banner,
            expectScreenshot,
        }) => {
            const blockAttrs = attrs.includes('width=') ? attrs : `width="full" ${attrs}`;
            const block = [`:::banner{${blockAttrs}}`, ...parts, ':::'].join('\n\n');
            await mount(
                <BannerStories.Banner
                    width={mobile ? mobileEditorWidth : 740}
                    initial={mobile ? withSurroundingText(block) : block}
                />,
                mobile ? mobileEditorOptions : undefined,
            );
            await expect(banner.blocks).toBeVisible();
            for (const image of await banner.images.all()) {
                await expect(image).toHaveJSProperty('complete', true);
                await expect(image).not.toHaveJSProperty('naturalWidth', 0);
            }
            if (attrs.includes('bg-image')) {
                // The background is a CSS image: the block paints it after the browser loads the file.
                await page.evaluate(async () => {
                    const image = new Image();
                    image.src = '/assets/banner-background.webp';
                    await image.decode();
                });
            }
            if (!mobile) await banner.hideToolbar();
            await expectScreenshot({
                component: editor.locators.component,
                themes: theme === 'both' ? undefined : [theme],
            });
        });
    }
}

test.describe('Banner layout', () => {
    testLayouts(layoutCases, 'desktop');
});

test.describe('Banner on mobile', () => {
    test.use({viewport: {width: 375, height: 812}});

    testLayouts(mobileLayoutCases, 'mobile');

    test('should fit the image and all three buttons at height S @wysiwyg', async ({
        mount,
        banner,
    }) => {
        const initial = [
            `:::banner{height="s" valign="bottom" ${layoutBackground}}`,
            ...layoutAll,
            ':::',
        ].join('\n\n');
        await mount(
            <BannerStories.Banner width={mobileEditorWidth} initial={initial} />,
            mobileEditorOptions,
        );

        await expect(banner.actions).toBeInViewport({ratio: 1});
        await expect(banner.images).toBeInViewport({ratio: 1});
    });

    const previews = [
        [
            'fit an image and two buttons',
            [`:::banner{${mobileImageAttrs}}`, ...mobileImageParts, ':::'],
        ],
        [
            'wrap the title and fit the buttons',
            [
                ':::banner{height="s" bg-color="blue-light"}',
                ...mobileText,
                mobileLongButtons,
                ':::',
                ':::banner{halign="end"}',
                ...mobileSingleAction,
                ':::',
            ],
        ],
    ] as const;
    for (const [name, parts] of previews) {
        test(`should ${name} in the mobile preview @markup`, async ({
            mount,
            editor,
            page,
            wait,
            expectScreenshot,
        }) => {
            const initial = withSurroundingText(parts.join('\n\n'));
            await mount(<BannerStories.Banner mode="markup" width={375} initial={initial} />, {
                rootStyle: {padding: 0},
            });
            await editor.switchPreview('visible');
            await expect(editor.locators.previewContent).toContainText('Next steps');
            await page.mouse.move(0, 0);
            await wait.tooltipsHidden();
            await expectScreenshot({component: editor.locators.component, themes: ['light']});
        });
    }

    test('should fit an empty banner to the mobile text column @wysiwyg', async ({
        mount,
        banner,
    }) => {
        await mount(
            <BannerStories.Banner width={mobileEditorWidth} initial={emptyBanner} />,
            mobileEditorOptions,
        );
        await expect(banner.blocks).toHaveCSS('width', '343px');
        await expect(banner.blocks).toHaveCSS('height', '236px');
        await expect(banner.blocks).toHaveCSS('border-radius', '0px');
    });

    test('should keep the settings inside a mobile viewport @wysiwyg', async ({
        mount,
        page,
        editor,
        banner,
        wait,
        expectScreenshot,
    }) => {
        await mount(
            <BannerStories.Banner width={375} initial={emptyBanner} />,
            panelScreenshotOptions,
        );
        await editor.focus();
        await editor.press('ControlOrMeta+Home');
        await banner.openSettings();
        expect(
            await banner.settings.evaluate((element) => element.scrollWidth <= element.clientWidth),
        ).toBe(true);
        await banner.select(banner.width, 'Full width');
        await expect(banner.blocks).toHaveClass(/g-md-banner-plugin_width_full/);
        await wait.markupPreview('width="full"');
        await banner.setExpandedSections();
        await expectScreenshot();
        await banner.setExpandedSections('Text', 'Buttons', 'Image and background');
        await banner.background.scrollIntoViewIfNeeded();
        await expect(banner.background).toBeInViewport();
        await page.addStyleTag({content: ':root { --g-md-banner-settings-gap: 4px; }'});
        await page.setViewportSize({width: 320, height: 480});
        await expect.poll(() => banner.settingsInsets()).toEqual({top: 56, right: 16, bottom: 16});
        expect((await banner.settings.boundingBox())?.x).toBe(0);
        await banner.background.scrollIntoViewIfNeeded();
        await expect(banner.background).toBeInViewport();
    });
});
