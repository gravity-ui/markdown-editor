import type {Locator} from '@playwright/test';

import {expect, test} from 'playwright/core';

import {ColumnsStories} from './Columns.helpers';

const column = (text: string, color?: string) =>
    [`:::columns-item${color ? `{bg-color="${color}"}` : ''}`, text, ':::'].join('\n');

const section = (columns: string[], color?: string) =>
    [`:::columns${color ? `{bg-color="${color}"}` : ''}`, ...columns, ':::'].join('\n');

const menuMarkup = [
    'Before',
    section([
        column('First column'),
        column('Second column', 'blue-light'),
        column('Third column'),
    ]),
    'After',
].join('\n\n');

type Edges = [left: number, width: number];

// The columns in the mockup, where the page layout is 1248 px wide.
const MOCKUP_LAYOUT = 1248;
const PAGE_GRID: Edges[] = [
    [0, 306],
    [314, 306],
    [628, 306],
    [942, 306],
];
const SECTION_GRID: Edges[] = [
    [8, 302],
    [318, 302],
    [628, 302],
    [938, 302],
];

const rect = async (locator: Locator) => {
    const value = await locator.boundingBox();
    if (!value) throw new Error('The element is not visible');
    return value;
};

test.describe('Columns', () => {
    test.beforeEach(async ({page}) => {
        await page.setViewportSize({width: 812, height: 900});
    });

    test('should place the columns on the grid of the mockup @wysiwyg', async ({
        mount,
        page,
        editor,
        expectScreenshot,
    }) => {
        await page.setViewportSize({width: 1308, height: 900});
        await mount(<ColumnsStories.Columns width={1256} />);
        await editor.assertMode('wysiwyg');
        const sections = page.locator('.ProseMirror .g-md-columns-plugin');
        await expect(sections).toHaveCount(8);
        const layout = await rect(editor.locators.contenteditable.locator(':scope > p').first());
        expect(layout.width).toBeCloseTo(MOCKUP_LAYOUT, 0);
        const columnsOf = (index: number) =>
            sections.nth(index).locator('.g-md-columns-item-plugin');
        const expectEdges = async (boxes: Locator, edges: Edges[]) => {
            await expect(boxes).toHaveCount(edges.length);
            const rects = await Promise.all(edges.map((_, index) => rect(boxes.nth(index))));
            rects.forEach(({x, width}, index) => {
                const [left, expectedWidth] = edges[index];
                expect(x - layout.x).toBeCloseTo(left, 0);
                expect(width).toBeCloseTo(expectedWidth, 0);
            });
        };

        // Without fills, the text of the outer columns is aligned with the page.
        await expectEdges(columnsOf(0).locator('p:first-child'), [
            [0, 290],
            [330, 274],
            [644, 274],
            [958, 290],
        ]);
        await expectEdges(columnsOf(1), PAGE_GRID);
        // The grid of a filled section is 8 px inside.
        await expectEdges(columnsOf(2), SECTION_GRID);
        await expectEdges(columnsOf(3), SECTION_GRID);
        await expectEdges(columnsOf(4), [
            [8, 612],
            [628, 612],
        ]);
        await expectEdges(columnsOf(5), [
            [8, 405.33],
            [421.33, 405.33],
            [834.67, 405.33],
        ]);
        await expectEdges(columnsOf(6), SECTION_GRID);
        await expectEdges(columnsOf(7), [
            [8, 240],
            [256, 240],
            [504, 240],
            [752, 240],
            [1000, 240],
        ]);

        await expectScreenshot({component: editor.locators.component});
    });

    test('should change and remove the fill of a column in its menu @wysiwyg', async ({
        mount,
        page,
        expectScreenshot,
    }) => {
        // The page fits the viewport, so the screenshot does not scroll it from under the pointer.
        await page.setViewportSize({width: 812, height: 1200});
        await mount(<ColumnsStories.Columns grid={false} initial={menuMarkup} width={760} />);
        const section = page.locator('.ProseMirror .g-md-columns-plugin');
        const columns = section.locator('.g-md-columns-item-plugin');
        const handle = page.getByRole('button', {name: 'Column actions'}).nth(1);
        const fill = page.getByRole('menuitem', {name: 'Background color'});
        const palette = page.getByRole('radiogroup', {name: 'Background color'});

        await handle.click();
        await fill.hover();
        await expect(palette).toBeVisible();
        await palette.hover();
        await expect(palette.getByRole('radio', {name: 'Blue 20%'})).toBeChecked();
        await expectScreenshot();

        await palette.getByRole('radio', {name: 'Green 50%'}).click();
        await expect(palette).toBeHidden();
        await expect(columns.nth(1)).toHaveAttribute('data-bg-color', 'green-medium');
        await expect(section).toHaveClass(/g-md-columns-plugin_fill_columns/);

        await handle.click();
        await fill.hover();
        await palette.getByRole('radio', {name: 'No color'}).click();
        await expect(columns.nth(1)).not.toHaveAttribute('data-bg-color');
        await expect(section).toHaveClass(/g-md-columns-plugin_fill_none/);
    });

    test('should preview the columns on the grid of the mockup @markup', async ({
        mount,
        page,
        editor,
        wait,
        expectScreenshot,
    }) => {
        await page.setViewportSize({width: 1308, height: 900});
        await mount(<ColumnsStories.Columns mode="markup" width={1256} />);
        await editor.switchPreview('visible');
        await page.mouse.move(0, 0);
        await wait.tooltipsHidden();
        await expect(editor.locators.previewContent.locator('.g-md-columns-plugin')).toHaveCount(8);
        await expectScreenshot();
    });
});
