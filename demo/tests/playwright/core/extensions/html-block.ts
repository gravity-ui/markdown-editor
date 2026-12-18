import type {Page} from '@playwright/test';

import {test as base} from '../index';

class HtmlBlock {
    readonly block;
    readonly preview;
    readonly code;
    readonly numbers;
    readonly save;
    readonly cancel;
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
        this.numbers = this.block.locator('.g-md-yfm-html-block-nodeview__line-numbers');
        this.save = this.block.getByRole('button', {name: 'Save', exact: true});
        this.cancel = this.block.getByRole('button', {name: 'Cancel'});
        this.remove = this.block.getByRole('button', {name: 'Remove'});
        this.visualMode = this.block.getByRole('radio', {name: 'Visual'});
        this.codeMode = this.block.getByRole('radio', {name: 'Code'});
        this.dialog = this.block.getByRole('dialog', {name: /Edit element/});
        this.paragraph = this.preview.locator('p').first();
        this.image = this.preview.locator('img').first();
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
