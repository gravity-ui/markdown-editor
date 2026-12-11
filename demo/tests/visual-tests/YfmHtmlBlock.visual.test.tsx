import {expect} from 'playwright/core';
import {test} from 'playwright/core/extensions/yfm-html-block';

import {YFMStories} from './YfmExtensions.helpers';

test.describe('YfmHtmlBlock', () => {
    test('should apply the theme config to the preview @wysiwyg', async ({
        mount,
        page,
        yfmHtmlBlock,
    }) => {
        await page.emulateMedia({colorScheme: 'dark'});
        await mount(<YFMStories.YfmHtmlBlock />);
        const preview = yfmHtmlBlock.previews.first();
        const body = yfmHtmlBlock.previewBody(0);

        await expect(preview).toBeVisible();
        await expect(body).toHaveClass('dark');
        await expect(body).toHaveAttribute('style', /--yfm-html-color-background:/);
    });
});
