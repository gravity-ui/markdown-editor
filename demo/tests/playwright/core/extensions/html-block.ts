import type {Page} from '@playwright/test';

import {test as base} from '../index';

class HtmlBlock {
    readonly block;
    readonly preview;
    readonly code;
    readonly numbers;
    readonly save;

    constructor(page: Page) {
        this.block = page.locator('.g-md-yfm-html-block-nodeview').first();
        this.preview = this.block.frameLocator('iframe');
        this.code = this.block.getByRole('textbox', {name: 'HTML'});
        this.numbers = this.block.locator('.g-md-yfm-html-block-nodeview__line-numbers');
        this.save = this.block.getByRole('button', {name: 'Save', exact: true});
    }

    async openCode() {
        await this.preview.locator('p').first().dblclick();
    }
}

type Fixtures = {htmlBlock: HtmlBlock};
type Test = ReturnType<typeof base.extend<Fixtures>>;

export const test: Test = base.extend<Fixtures>({
    htmlBlock: async ({page}, use) => {
        await use(new HtmlBlock(page));
    },
});
