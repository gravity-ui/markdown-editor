import type {Expect, Locator, Page} from '@playwright/test';

import {test as base, expect} from '../index';

export class BannerBlock {
    readonly blocks: Locator;
    readonly layouts: Locator;
    readonly bodies: Locator;
    readonly toolbar: Locator;
    readonly title: Locator;
    readonly titleSizeButton: Locator;
    readonly titleColorButton: Locator;
    readonly content: Locator;
    readonly selectionColorButton: Locator;
    readonly imageRemoveButton: Locator;
    readonly imagePlaceholder: Locator;
    readonly imagePopup: Locator;
    readonly settingsButton: Locator;
    readonly removeButton: Locator;
    readonly settings: Locator;
    readonly height: Locator;
    readonly width: Locator;
    readonly closeButton: Locator;
    readonly options: Locator;
    readonly images: Locator;
    readonly backgroundPopup: Locator;
    protected readonly page: Page;
    protected readonly expect: Expect;

    constructor(page: Page, expect: Expect) {
        this.page = page;
        this.expect = expect;
        this.blocks = page.locator('.ProseMirror .g-md-banner-plugin');
        this.layouts = page.locator('.ProseMirror .g-md-banner-plugin__layout');
        this.bodies = this.blocks.locator('.g-md-banner-plugin__body');
        this.toolbar = page.getByTestId('g-md-toolbar-banner');
        this.title = this.blocks.getByRole('heading');
        const titleToolbar = page.getByTestId('g-md-toolbar-banner-title');
        this.titleSizeButton = titleToolbar.getByTestId('g-md-banner-title-size');
        this.titleColorButton = titleToolbar.getByRole('button', {name: 'Text color'});
        this.content = this.blocks.locator('.g-md-banner-content-plugin');
        this.selectionColorButton = page
            .getByTestId('g-md-toolbar-selection')
            .getByRole('button', {name: 'Text color'});
        this.settingsButton = this.toolbar.getByRole('button', {name: 'Settings', exact: true});
        this.removeButton = this.toolbar.getByRole('button', {name: 'Delete', exact: true});
        this.settings = page.getByRole('dialog', {name: 'Banner settings'});
        this.height = this.settings.getByRole('combobox', {name: 'Height', exact: true});
        this.width = this.settings.getByRole('combobox', {name: 'Width', exact: true});
        this.closeButton = this.settings.getByRole('button', {name: 'Close', exact: true});
        this.options = page.getByRole('option');
        this.images = this.blocks.locator('img.g-md-banner-image-plugin');
        this.backgroundPopup = page.getByRole('dialog', {name: 'Background', exact: true});
        this.imageRemoveButton = this.blocks.getByRole('button', {name: 'Delete image'});
        this.imagePlaceholder = this.blocks.getByRole('button', {name: 'Add image'});
        this.imagePopup = page.getByRole('dialog', {name: 'Image', exact: true});
    }

    titleSize(level: number) {
        return this.page.getByRole('option', {name: `Heading ${level}`, exact: true});
    }

    textColor(name: string) {
        return this.page.getByTestId('g-md-toolbar-menu').getByText(name, {exact: true});
    }

    option(name: string) {
        return this.page.getByRole('option', {name, exact: true});
    }

    toggle(name: string) {
        return this.settings.getByRole('switch', {name, exact: true});
    }

    async clickToggle(name: string) {
        await this.settings.getByText(name, {exact: true}).click();
    }

    section(name: string) {
        return this.settings.getByRole('button', {name, exact: true});
    }

    alignment(direction: string, value: string) {
        return this.settings
            .getByRole('radiogroup', {name: direction, exact: true})
            .getByRole('radio', {name: value, exact: true});
    }

    get background() {
        return this.settings.getByRole('button', {name: 'Background No background', exact: true});
    }

    backgroundTab(name: string) {
        return this.backgroundPopup.getByRole('tab', {name, exact: true});
    }

    backgroundSwatch(name: string) {
        return this.backgroundPopup.getByRole('radio', {name, exact: true});
    }

    /** Collapses every section except the given ones. */
    async setExpandedSections(...expanded: string[]) {
        for (const name of ['Text', 'Buttons', 'Image and background']) {
            const section = this.section(name);
            const isExpanded = (await section.getAttribute('aria-expanded')) === 'true';
            if (isExpanded !== expanded.includes(name)) await section.click();
        }
        // The pointer leaves the panel, so a screenshot shows no hovered button.
        await this.page.mouse.move(0, 0);
    }

    /** Distances from the top and right edges of the block to the panel. */
    async settingsInsets() {
        const [block, settings] = await Promise.all([
            this.blocks.boundingBox(),
            this.settings.boundingBox(),
        ]);
        return (
            block &&
            settings && [
                Math.round(settings.y - block.y),
                Math.round(block.x + block.width - settings.x - settings.width),
            ]
        );
    }

    async settingsBottom() {
        const settings = await this.settings.boundingBox();
        return settings && Math.round(settings.y + settings.height);
    }

    /** The editor opens with the cursor in the first block, which shows its toolbar. */
    async hideToolbar() {
        await this.expect(this.toolbar).toBeVisible();
        await this.page.keyboard.press('Escape');
        await this.expect(this.toolbar).toBeHidden();
    }

    /** The selection frame lies on the banner, not on its full-width layout, and replaces the dashed frame. */
    async expectSelectionFrame() {
        await this.expect(this.layouts).toHaveClass(/pm-node-selected/);
        await this.expect(this.layouts).toHaveCSS('box-shadow', 'none');
        await this.expect(this.blocks).not.toHaveCSS('box-shadow', 'none');
        await this.expect(this.blocks).not.toHaveCSS('outline-style', 'dashed');
    }

    async openSettings() {
        await this.settingsButton.click();
        await this.expect(this.settings).toBeVisible();
    }

    async select(control: Locator, value: string) {
        await control.click();
        await this.option(value).click();
    }
}

type BannerFixtures = {banner: BannerBlock};
type Test = ReturnType<typeof base.extend<BannerFixtures>>;

export const test: Test = base.extend<BannerFixtures>({
    banner: async ({page}, use) => {
        await use(new BannerBlock(page, expect));
    },
});
