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
    readonly visualMode;
    readonly codeMode;
    readonly dialog;
    readonly paragraph;
    readonly image;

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
        this.dialog = this.block.getByRole('dialog', {name: /Edit element/});
        const actions = this.toolbar.or(this.dialog);
        this.save = actions.getByRole('button', {name: 'Save', exact: true});
        this.copy = this.toolbar.getByRole('button', {name: 'Copy'});
        this.close = this.toolbar.getByRole('button', {name: 'Close'});
        this.cancel = actions.getByRole('button', {name: 'Cancel'});
        this.remove = this.block.getByRole('button', {name: 'Remove'});
        this.visualMode = this.block.getByRole('radio', {name: 'Visual'});
        this.codeMode = this.block.getByRole('radio', {name: 'Code'});
        this.paragraph = this.preview.locator('p').first();
        this.image = this.preview.locator('img').first();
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
        await this.codeMode.check();
    }

    async clickText(text: string) {
        const position = await this.paragraph.evaluate((element, part) => {
            const node = element.firstChild;
            if (!node?.textContent) throw new Error('Missing paragraph text');
            const range = element.ownerDocument.createRange();
            range.setStart(node, node.textContent.indexOf(part));
            range.collapse(true);
            const caret = range.getBoundingClientRect();
            const rect = element.getBoundingClientRect();
            return {x: caret.left - rect.left, y: caret.top - rect.top + caret.height / 2};
        }, text);
        await this.paragraph.click({position});
    }
}

type Fixtures = {htmlBlock: HtmlBlock};
type Test = ReturnType<typeof base.extend<Fixtures>>;

export const test: Test = base.extend<Fixtures>({
    htmlBlock: async ({page}, use) => {
        await use(new HtmlBlock(page));
    },
});
