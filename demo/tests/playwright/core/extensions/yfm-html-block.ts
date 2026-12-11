import type {Locator, Page} from '@playwright/test';

import {test as base} from '../index';

export class YfmHtmlBlock {
    readonly previews: Locator;

    constructor(page: Page) {
        this.previews = page.locator('.ProseMirror .g-md-yfm-html-block-nodeview__content');
    }

    previewBody(index: number) {
        return this.previews.nth(index).contentFrame().locator('body');
    }
}

type YfmHtmlBlockFixtures = {yfmHtmlBlock: YfmHtmlBlock};
type Test = ReturnType<typeof base.extend<YfmHtmlBlockFixtures>>;

export const test: Test = base.extend<YfmHtmlBlockFixtures>({
    yfmHtmlBlock: async ({page}, use) => {
        await use(new YfmHtmlBlock(page));
    },
});
