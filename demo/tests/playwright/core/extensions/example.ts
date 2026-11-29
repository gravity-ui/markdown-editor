import type {Locator, Page} from '@playwright/test';

import {test as base} from '../index';

class ExampleBlock {
    readonly body;
    readonly label;
    readonly previewBody;

    constructor(page: Page, preview: Locator) {
        this.body = page.locator('.ProseMirror .g-md-example');
        this.label = page.locator('.g-md-example-nodeview').getByRole('status');
        this.previewBody = preview.locator('.g-md-example');
    }
}

type Fixtures = {example: ExampleBlock};
type Test = ReturnType<typeof base.extend<Fixtures>>;

export const test: Test = base.extend<Fixtures>({
    example: async ({page, editor}, use) =>
        use(new ExampleBlock(page, editor.locators.previewContent)),
});
