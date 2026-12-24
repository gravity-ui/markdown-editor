import type {Page} from '@playwright/test';

import {test as base} from '../index';

const lineNumberSelector = '.g-md-yfm-html-block-nodeview__line-number';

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
    readonly copy;
    readonly save;
    readonly cancel;
    readonly close;
    readonly remove;

    constructor(page: Page) {
        this.block = page.locator('.g-md-yfm-html-block-nodeview').first();
        this.preview = this.block.frameLocator('iframe');
        this.code = this.block.getByRole('textbox', {name: 'HTML'});
        this.source = this.block.locator('.g-md-yfm-html-block-nodeview__code');
        this.toolbar = page.getByRole('toolbar', {name: 'HTML', exact: true});
        this.wrapping = this.toolbar.getByRole('button', {name: 'Text wrapping'});
        this.lineNumbers = this.toolbar.getByRole('button', {name: 'Line numbers'});
        this.marker = this.source.getByText('::: html', {exact: true});
        this.numbers = this.block.locator(lineNumberSelector);
        this.copy = this.toolbar.getByRole('button', {name: 'Copy'});
        this.close = this.toolbar.getByRole('button', {name: 'Close'});
        this.cancel = this.toolbar.getByRole('button', {name: 'Cancel'});
        this.save = this.toolbar.getByRole('button', {name: 'Save', exact: true});
        this.remove = this.toolbar.getByRole('button', {name: 'Remove'});
    }

    async scrollRight() {
        return this.source.evaluate((el) => {
            el.scrollTo(el.scrollWidth, 0);
            return el.scrollLeft;
        });
    }

    async jumpTo(edge: 'start' | 'end') {
        return this.source.evaluate(
            async (el, {direction, selector}) => {
                el.scrollTo(0, direction === 'start' ? 0 : el.scrollHeight);
                await new Promise(requestAnimationFrame);
                const numbers = el.querySelectorAll(selector);
                // Skip the opening and closing block markers.
                return numbers[direction === 'start' ? 1 : numbers.length - 2].textContent;
            },
            {direction: edge, selector: lineNumberSelector},
        );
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
