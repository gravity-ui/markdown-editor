import type {Page} from '@playwright/test';

import {test as base} from '../index';

class HtmlBlock {
    readonly block;
    readonly preview;
    readonly code;
    readonly source;
    readonly numbers;
    readonly marker;
    readonly toolbar;
    readonly wrapping;
    readonly lineNumbers;
    readonly save;
    readonly cancel;
    readonly close;

    constructor(page: Page) {
        this.block = page.locator('.g-md-yfm-html-block-nodeview').first();
        this.preview = this.block.frameLocator('iframe');
        this.code = this.block.getByRole('textbox', {name: 'HTML'});
        this.source = this.block.locator('.g-md-yfm-html-block-nodeview__code');
        this.toolbar = page.getByRole('toolbar', {name: 'HTML', exact: true});
        this.wrapping = this.toolbar.getByRole('button', {name: 'Text wrapping'});
        this.lineNumbers = this.toolbar.getByRole('button', {name: 'Line numbers'});
        this.marker = this.source.getByText('::: html', {exact: true});
        this.numbers = this.block.locator('.g-md-yfm-html-block-nodeview__line-number');
        this.close = this.toolbar.getByRole('button', {name: 'Close'});
        this.cancel = this.toolbar.getByRole('button', {name: 'Cancel'});
        this.save = this.toolbar.getByRole('button', {name: 'Save', exact: true});
    }

    async scrollRight() {
        return this.source.evaluate((el) => {
            el.scrollTo(el.scrollWidth, 0);
            return el.scrollLeft;
        });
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
