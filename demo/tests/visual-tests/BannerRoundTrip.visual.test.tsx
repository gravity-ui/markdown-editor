import {expect} from 'playwright/core';
import {test} from 'playwright/core/extensions/banner';

import {bannerCases} from '../../src/stories/banner/banner-cases';

import {BannerStories} from './Banner.helpers';

test.describe('Banner round trip', () => {
    for (const {name, source, saved} of bannerCases) {
        test(`should preserve ${name} through HTML and mode changes @wysiwyg @markup`, async ({
            mount,
            editor,
            banner,
        }) => {
            await mount(<BannerStories.Banner initial={source} />);
            await expect(banner.blocks.first()).toBeVisible();
            await editor.switchMode('markup');
            expect(await editor.getValue()).toBe(saved);
            await editor.switchPreview('visible');
            await expect(banner.previewBlocks.first()).toBeVisible();
            const html = await editor.locators.previewContent.innerHTML();

            await editor.switchPreview('hidden');
            await editor.fill('');
            await editor.switchMode('wysiwyg');
            await editor.paste({'text/html': html});
            await expect(banner.blocks.first()).toBeVisible();
            await editor.switchMode('markup');
            expect(await editor.getValue()).toBe(saved);
        });
    }
});
