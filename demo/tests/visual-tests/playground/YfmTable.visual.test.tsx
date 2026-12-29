import type {YFMMods} from '@gravity-ui/markdown-viewer';
import {ThemeProvider} from '@gravity-ui/uikit';
import dd from 'ts-dedent';

import {expect, test} from 'playwright/core';

import {TableCellSelection} from '../utils/table-cell-test-editors';

import {Playground} from './Playground.helpers';

test.describe('YfmTable', () => {
    test.describe('insert', () => {
        test.beforeEach(async ({mount}) => {
            await mount(<Playground initial="" />);
        });

        test('should insert via toolbar in @wysiwyg mode', async ({
            page,
            wait,
            editor,
            expectScreenshot,
        }) => {
            const tableLocator = editor.getBySelectorInContenteditable(
                await editor.yfmTable.getTable(),
            );

            await editor.switchMode('wysiwyg');

            await editor.clickAdditionalToolbarButton('Table');
            await wait.timeout();

            await tableLocator.waitFor({state: 'visible'});

            await editor.assertAdditionalToolbarButtonEnabled('Table');
            await editor.hideToolbarMoreMenu();

            await page.mouse.move(-50, -50);

            await expect(tableLocator).toHaveCount(1);
            await wait.timeout(500); //waiting for changes in .playground__markup
            await expectScreenshot();
        });

        test('should insert via toolbar in @markup mode', async ({
            page,
            editor,
            expectScreenshot,
            wait,
        }) => {
            await editor.switchMode('markup');

            await editor.clickAdditionalToolbarButton('Table');
            await wait.timeout();

            await editor.assertAdditionalToolbarButtonEnabled('Table');
            await editor.hideToolbarMoreMenu();

            await page.mouse.move(-50, -50);

            await wait.tooltipsHidden();
            await expectScreenshot();
        });

        test('should insert via command menu in @wysiwyg mode', async ({
            page,
            wait,
            editor,
            expectScreenshot,
        }) => {
            const tableLocator = editor.getBySelectorInContenteditable(
                await editor.yfmTable.getTable(),
            );

            await editor.switchMode('wysiwyg');

            await editor.selectFromCommandMenu('tab', 'Table');

            await page.mouse.move(-50, -50);

            await tableLocator.waitFor({state: 'visible'});
            await expect(tableLocator).toHaveCount(1);
            await wait.timeout(500); //waiting for changes in .playground__markup
            await expectScreenshot();
        });
    });

    test('should move vertically across fully covered rows and leave the table @wysiwyg', async ({
        mount,
        editor,
        page,
    }) => {
        const initial = dd`
        #|
        || side | one ||
        || ^    | ^   ||
        || ^    | ^   ||
        || ^    | two ||
        |#
        `;

        const pageErrors: Error[] = [];
        page.on('pageerror', (error) => pageErrors.push(error));
        await mount(<Playground initial={initial} />);

        const table = await editor.yfmTable.getTable(editor.locators.contenteditable);
        const cells = await editor.yfmTable.getCells(table);

        await editor.yfmTable.focusCellByText('one', table);
        await editor.press('End');
        await editor.press('ArrowDown');
        await editor.pressSequentially('!');
        await expect(cells).toHaveText(['side', 'one', '!two']);

        await editor.press('Home');
        await editor.press('ArrowUp');
        await editor.pressSequentially('!');
        await expect(cells).toHaveText(['side', '!one', '!two']);

        await editor.yfmTable.focusCellByText('side', table);
        await editor.press('End');
        await editor.press('ArrowDown');
        await editor.pressSequentially('!');
        const paragraph = editor.yfmTable.getParagraphAfterTable(editor.locators.contenteditable);
        await expect(paragraph).toHaveText('!');
        await expect(cells).toHaveText(['side', '!one', '!two']);
        expect(pageErrors).toEqual([]);
    });

    test('should move focus to the adjacent cell @wysiwyg', async ({
        mount,
        page,
        editor,
        browserName,
        platform,
    }) => {
        test.skip(browserName === 'webkit' && platform === 'linux', 'dont work in webkit at linux');

        const initial = dd`
        #|
        || one   | two  ||
        || three | four ||
        |#
        `;

        await mount(<Playground initial={initial} />);

        const tableLocator = (
            await editor.yfmTable.getTable(editor.locators.contenteditable)
        ).first();
        await editor.yfmTable.focusFirstCell(tableLocator);

        await page.keyboard.press('Tab');
        let selText = await page.evaluate(getSelText);
        expect(selText).toBe('two');

        await page.keyboard.press('Tab');
        selText = await page.evaluate(getSelText);
        expect(selText).toBe('three');

        await page.keyboard.press('Tab');
        selText = await page.evaluate(getSelText);
        expect(selText).toBe('four');

        await page.keyboard.press('Shift+Tab');
        selText = await page.evaluate(getSelText);
        expect(selText).toBe('three');

        await page.keyboard.press('Shift+Tab');
        selText = await page.evaluate(getSelText);
        expect(selText).toBe('two');

        await page.keyboard.press('Shift+Tab');
        selText = await page.evaluate(getSelText);
        expect(selText).toBe('one');

        function getSelText() {
            return document.getSelection()?.toString();
        }
    });

    test.describe('RTL controls @wysiwyg', () => {
        test.beforeEach(async ({mount, editor}) => {
            const markup =
                '#|\n|| First | Second | Third | Fourth | Fifth | Sixth | Seventh | Eighth ||\n|#';
            await mount(
                <ThemeProvider direction="rtl" scoped>
                    <TableCellSelection initialMarkup={markup} viewWidth={340} />
                </ThemeProvider>,
                {rootStyle: {marginInline: 'auto'}},
            );
            await editor.yfmTable.focusFirstCell();
        });

        test('should show row controls on the right and open the menu to the left', async ({
            editor,
        }) => {
            const controls = editor.yfmTable;
            const table = await controls.getTable();
            const {right} = await controls.getRect(table);
            const row = (await controls.getRowButtons()).first();
            const plus = controls.buttonPlusRowLocator.first();
            await expect
                .poll(async () => (await controls.getRect(row)).right)
                .toBeGreaterThan(right);
            await expect
                .poll(async () => (await controls.getRect(plus)).left)
                .toBeGreaterThan(right);

            await row.click();
            const menu = controls.getMenuLocator('row');
            await expect(menu).toBeVisible();
            await expect.poll(async () => (await controls.getRect(menu)).right).toBeLessThan(right);
        });

        test('should preview a new column at the left edge of the first cell', async ({editor}) => {
            const controls = editor.yfmTable;
            const table = await controls.getTable();
            const first = (await controls.getCells(table)).first();
            const plus = controls.buttonPlusColumnLocator.first();
            const {left} = await controls.getRect(first);
            await plus.hover({scroll: 'none'});
            const plusX = async () => (await controls.getRect(plus)).centerX;
            const cursorX = async () => (await controls.getRect(controls.insertCursor)).centerX;
            await expect.poll(cursorX).toBeCloseTo(left, 0);

            await editor.tableCellSelection.scrollTableBy(table, -5);
            await expect.poll(plusX).toBeCloseTo(left + 5, 0);
            await expect.poll(cursorX).toBeCloseTo(left + 5, 0);

            await editor.tableCellSelection.scrollTableBy(table, 5);
            await expect.poll(cursorX).toBeCloseTo(left, 0);
        });

        test('should show the column plus when the left edge scrolls back into view', async ({
            editor,
        }) => {
            const controls = editor.yfmTable;
            const table = await controls.getTable();
            const first = (await controls.getCells()).first();
            const {width} = await controls.getRect(first);
            const plus = controls.buttonPlusColumnLocator.first();
            await expect(plus).toBeVisible();
            await editor.tableCellSelection.scrollTableBy(table, -2 * width);
            await expect(plus).toBeHidden();
            await editor.tableCellSelection.scrollTableBy(table, 1.5 * width);
            await expect(plus).toBeVisible();
        });

        test('should use the latest scroll position when dropping a column', async ({editor}) => {
            const controls = editor.yfmTable;
            const table = await controls.getTable(editor.locators.contenteditable);
            const cells = await controls.getCells(table);
            await controls.startDrag('column', cells.first(), cells.nth(1));
            await expect(controls.dragPreview).toHaveCSS('direction', 'rtl');
            await controls.expectColumnDropAt(cells.nth(1), 'left');
            const {width} = await controls.getRect(cells.nth(2));
            await editor.tableCellSelection.scrollTableBy(table, -width);
            await controls.finishDrag();
            await expect(cells.nth(2)).toHaveText('First');
        });

        test('should move the first column to the end after auto-scrolling left', async ({
            editor,
        }) => {
            const controls = editor.yfmTable;
            const table = await controls.getTable(editor.locators.contenteditable);
            const cells = await controls.getCells(table);
            await controls.startDrag('column', cells.first(), table, 5);
            await expect
                .poll(() => table.evaluate((el) => el.scrollWidth - el.clientWidth + el.scrollLeft))
                .toBeLessThanOrEqual(1);
            await controls.expectColumnDropAt(cells.last(), 'left');
            await controls.finishDrag();
            await expect(cells.last()).toHaveText('First');
        });

        test('should mirror the column insertion icons', async ({editor, expectScreenshot}) => {
            const controls = editor.yfmTable;
            await (await controls.getColumnButtons()).first().click();
            await expectScreenshot({component: controls.getColumnInsertGroup(), themes: ['light']});
        });
    });

    test.describe('drag and drop @wysiwyg', () => {
        for (const type of ['row', 'column'] as const) {
            test(`should remove the ${type} preview when the editor unmounts`, async ({
                mount,
                editor,
            }) => {
                const component = await mount(
                    <TableCellSelection initialMarkup={'#|\n|| A | B ||\n|| C | D ||\n|#'} />,
                );
                const controls = editor.yfmTable;
                const cells = await controls.getCells();
                await controls.startDrag(type, cells.first(), cells.last());
                await expect(controls.dropCursor).toBeVisible();
                await component.unmount();
                await expect(controls.dragPreview).toBeHidden();
                await expect(controls.dropCursor).toBeHidden();
            });
        }

        for (const direction of ['rtl', 'ltr'] as const) {
            test(`should align the row preview with the scrolled ${direction.toUpperCase()} table`, async ({
                mount,
                editor,
            }) => {
                const markup =
                    '#|\n|| A | > | B | C ||\n|| January | February | March | April ||\n|#';
                await mount(
                    <ThemeProvider direction={direction} scoped>
                        <TableCellSelection initialMarkup={markup} viewWidth={260} />
                    </ThemeProvider>,
                );
                const controls = editor.yfmTable;
                const table = await controls.getTable(editor.locators.contenteditable);
                const cell = (await controls.getCells(table)).nth(2);
                await cell.scrollIntoViewIfNeeded();
                const scrollLeft = await table.evaluate((element) => element.scrollLeft);
                expect(scrollLeft).not.toBe(0);
                const {right} = await controls.getRect(cell);
                await controls.startDrag('row', cell);
                await expect(controls.dragPreview).toHaveCSS('direction', direction);
                const preview = await controls.getTable(controls.dragPreview);
                await expect(preview).toHaveJSProperty('scrollLeft', scrollLeft);
                const previewCell = (await controls.getCells(preview)).last();
                expect((await controls.getRect(previewCell)).right).toBeCloseTo(right, 0);
                await controls.finishDrag();
            });
        }

        test('should position the merged column preview in RTL', async ({mount, editor}) => {
            const markup = '#|\n|| A | > | B ||\n|| C | D | E ||\n|#';
            await mount(
                <ThemeProvider direction="rtl" scoped>
                    <TableCellSelection initialMarkup={markup} viewWidth={560} />
                </ThemeProvider>,
                {rootStyle: {marginInline: 'auto'}, styles: 'body { direction: rtl; }'},
            );
            const controls = editor.yfmTable;
            const cells = await controls.getCells();
            await controls.startDrag('column', cells.first(), cells.nth(1));
            const target = await controls.getRect(cells.nth(1));
            await expect(controls.dragPreview).toBeInViewport();
            await expect
                .poll(async () => (await controls.getRect(controls.dragPreview)).left)
                .toBeLessThan(target.centerX);
            await controls.finishDrag();
        });

        test('should follow an LTR table inside an RTL theme', async ({mount, editor}) => {
            await mount(
                <ThemeProvider direction="rtl" scoped>
                    <TableCellSelection initialMarkup={'#|\n|| A | B | C ||\n|#'} />
                </ThemeProvider>,
                {styles: '.g-md-yfm-table-view { direction: ltr; }'},
            );
            const controls = editor.yfmTable;
            const cells = await controls.getCells();
            await controls.startDrag('column', cells.first(), cells.last());
            await expect(controls.dragPreview).toHaveCSS('direction', 'ltr');
            await controls.expectColumnDropAt(cells.last(), 'right');
            await controls.finishDrag();
            await expect(cells).toHaveText(['B', 'C', 'A']);
        });
    });

    test('should show floating plus buttons only if table is focused @wysiwyg', async ({
        mount,
        page,
        editor,
    }) => {
        const initial = dd`
        zero

        #|
        || one   | two  ||
        || three | four ||
        |#
        `;

        await mount(<Playground initial={initial} />);

        const rowPlusBtn = editor.yfmTable.buttonPlusRowLocator;
        const columnPlusBtn = editor.yfmTable.buttonPlusColumnLocator;

        await expect(rowPlusBtn).toBeHidden();
        await expect(columnPlusBtn).toBeHidden();

        await page.keyboard.press('ArrowDown');

        for (const loc of [...(await rowPlusBtn.all()), ...(await columnPlusBtn.all())]) {
            await expect(loc).toBeVisible();
        }
    });

    test('should add row via click on floating plus button @wysiwyg', async ({
        page,
        wait,
        mount,
        editor,
        expectScreenshot,
    }) => {
        const initial = dd`
        #|
        || one   | two  ||
        || three | four ||
        |#
        `;

        await mount(<Playground initial={initial} />);

        const tableLocator = (
            await editor.yfmTable.getTable(editor.locators.contenteditable)
        ).first();
        const rowsLocator = await editor.yfmTable.getRows(tableLocator);
        const cellsLocator = await editor.yfmTable.getCells(tableLocator);

        await editor.yfmTable.focusFirstCell(tableLocator);

        await editor.yfmTable.clickPlusRow(tableLocator);
        await expect(rowsLocator).toHaveCount(3);
        await expect(cellsLocator).toHaveCount(6);

        await editor.yfmTable.clickPlusRow(tableLocator);
        await expect(rowsLocator).toHaveCount(4);
        await expect(cellsLocator).toHaveCount(8);

        await editor.focus();
        await page.keyboard.press('Escape');
        await editor.blur();

        await page.mouse.move(-50, -50);
        await wait.timeout(500); //waiting for changes in .playground__markup
        await expectScreenshot();
    });

    test('should add column via click on floating plus button @wysiwyg', async ({
        page,
        wait,
        mount,
        editor,
        expectScreenshot,
    }) => {
        const initial = dd`
        #|
        || one   | two  ||
        || three | four ||
        |#
        `;

        await mount(<Playground initial={initial} />);

        const tableLocator = (
            await editor.yfmTable.getTable(editor.locators.contenteditable)
        ).first();
        const rowsLocator = await editor.yfmTable.getRows(tableLocator);
        const cellsLocator = await editor.yfmTable.getCells(tableLocator);

        await editor.yfmTable.focusFirstCell(tableLocator);

        await editor.yfmTable.clickPlusColumn(tableLocator);
        await expect(rowsLocator).toHaveCount(2);
        await expect(cellsLocator).toHaveCount(6);

        await editor.yfmTable.clickPlusColumn(tableLocator);
        await expect(rowsLocator).toHaveCount(2);
        await expect(cellsLocator).toHaveCount(8);

        await editor.focus();
        await page.keyboard.press('Escape');
        await editor.blur();

        await page.mouse.move(-50, -50);
        await wait.timeout(500); //waiting for changes in .playground__markup
        await expectScreenshot();
    });

    test.skip('should show menu buttons only for current cell @wysiwyg', async ({
        mount,
        wait,
        page,
        editor,
    }) => {
        const initial = dd`
        #|
        || one   | two   | three ||
        || four  | five  | six   ||
        || seven | eight | nine  ||
        |#
        `;

        await mount(<Playground initial={initial} />);

        const tableLocator = (
            await editor.yfmTable.getTable(editor.locators.contenteditable)
        ).first();
        const cellsLocator = await editor.yfmTable.getCells(tableLocator);

        const rowButtons = await editor.yfmTable.getRowButtons();
        const columnButtons = await editor.yfmTable.getColumnButtons();

        await page.mouse.move(-50, -50);
        await wait.timeout(100);

        await expectRowButtonsIsHidden(-1);
        await expectColumnButtonsIsHidden(-1);

        await cellsLocator.first().hover();
        await rowButtons.first().waitFor({state: 'visible'});
        await columnButtons.first().waitFor({state: 'visible'});
        await expectRowButtonsIsHidden(0);
        await expectColumnButtonsIsHidden(0);

        await cellsLocator.nth(4).hover(); // fifth cell
        await rowButtons.nth(1).waitFor({state: 'visible'});
        await columnButtons.nth(1).waitFor({state: 'visible'});
        await expectRowButtonsIsHidden(1);
        await expectColumnButtonsIsHidden(1);

        await cellsLocator.last().hover();
        await rowButtons.last().waitFor({state: 'visible'});
        await columnButtons.last().waitFor({state: 'visible'});
        await expectRowButtonsIsHidden(2);
        await expectColumnButtonsIsHidden(2);

        async function expectRowButtonsIsHidden(exclude: number) {
            const all = await rowButtons.all();
            for (let i = 0; i < all.length; i++) {
                if (i !== exclude) await expect(all[i]).toBeHidden();
            }
        }

        async function expectColumnButtonsIsHidden(exclude: number) {
            const all = await columnButtons.all();
            for (let i = 0; i < all.length; i++) {
                if (i !== exclude) await expect(all[i]).toBeHidden();
            }
        }
    });

    test.describe('cell menu @wysiwyg', () => {
        test.beforeEach(async ({mount, editor}) => {
            const initial = dd`
            #|
            || one   | two  ||
            || three | four ||
            |#
            `;

            await mount(<Playground initial={initial} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();

            await tableLocator.waitFor({state: 'visible'});
            await editor.yfmTable.focusFirstCell(tableLocator);
        });

        test('row menu', async ({editor, expectScreenshot}) => {
            await (await editor.yfmTable.getCells()).first().hover();
            const rowButton = (await editor.yfmTable.getRowButtons()).first();
            await rowButton.waitFor({state: 'visible'});
            await rowButton.click();

            const menu = editor.yfmTable.getMenuLocator('row');
            await menu.waitFor({state: 'visible'});

            await expectScreenshot({component: menu});
        });

        test('column menu', async ({editor, expectScreenshot}) => {
            await (await editor.yfmTable.getCells()).first().hover();
            const columnButton = (await editor.yfmTable.getColumnButtons()).first();
            await columnButton.waitFor({state: 'visible'});
            await columnButton.click();

            const menu = editor.yfmTable.getMenuLocator('column');
            await menu.waitFor({state: 'visible'});
            await expectScreenshot({component: menu});
        });

        test('should tab through the palette and vertical alignment to horizontal alignment', async ({
            editor,
            page,
        }) => {
            const controls = editor.yfmTable;
            const table = await controls.getTable(editor.locators.contenteditable);
            await controls.openFirstMenu('row', table);
            await controls.openCellBgPaletteWithKeyboard('row');
            for (const swatch of await controls.getCellBgSwatches().all()) {
                await expect(swatch).toBeFocused();
                await page.keyboard.press('Tab');
            }

            const vertical = controls.getCellActionLocator('row', 'cell-valign');
            await expect(vertical).toBeFocused();
            await expect(controls.cellBgPaletteLocator).toBeHidden();
            await page.keyboard.press('Space');
            const items = controls.getAlignmentItems('valign');
            await expect(items).toHaveCount(3);
            for (const item of await items.all()) {
                await expect(item).toBeFocused();
                await page.keyboard.press('Tab');
            }

            const horizontal = controls.getCellActionLocator('row', 'cell-halign');
            await expect(horizontal).toBeFocused();
            await expect(items).toHaveCount(0);
            await page.keyboard.press('Shift+Tab');
            await expect(vertical).toBeFocused();
        });

        test('should return to the palette with Enter after Shift+Tab', async ({editor, page}) => {
            const controls = editor.yfmTable;
            const table = await controls.getTable(editor.locators.contenteditable);
            await controls.openFirstMenu('row', table);
            const background = await controls.openCellBgPaletteWithKeyboard('row');
            await page.keyboard.press('Shift+Tab');
            await expect(background).toBeFocused();
            await page.keyboard.press('Enter');
            await expect(controls.getCellBgSwatchLocator('No color')).toBeFocused();
        });

        test('should return to alignment options with Space after Shift+Tab', async ({
            editor,
            page,
        }) => {
            const controls = editor.yfmTable;
            const table = await controls.getTable(editor.locators.contenteditable);
            await controls.openFirstMenu('column', table);
            const vertical = await controls.openAlignmentMenuWithKeyboard('column', 'valign');
            await page.keyboard.press('Shift+Tab');
            await expect(vertical).toBeFocused();
            await page.keyboard.press('Space');
            await expect(controls.getAlignmentItems('valign').first()).toBeFocused();
        });

        test('should close the palette on Escape after tabbing back to its trigger', async ({
            editor,
            page,
        }) => {
            const controls = editor.yfmTable;
            const table = await controls.getTable(editor.locators.contenteditable);
            await controls.openFirstMenu('row', table);
            const background = await controls.openCellBgPaletteWithKeyboard('row');
            await page.keyboard.press('Shift+Tab');
            await expect(background).toBeFocused();
            await page.keyboard.press('Escape');

            await expect(controls.cellBgPaletteLocator).toBeHidden();
            await expect(background).toBeFocused();
        });

        test('should return focus to the column action on Escape after keyboard alignment', async ({
            editor,
            page,
        }) => {
            const controls = editor.yfmTable;
            const table = await controls.getTable(editor.locators.contenteditable);
            await controls.openFirstMenu('column', table);
            const horizontal = await controls.openAlignmentMenuWithKeyboard('column', 'halign');
            await page.keyboard.press('Tab');
            await page.keyboard.press('Enter');
            await expect(controls.getAlignmentItems('halign', true)).toHaveText(['Center']);
            await page.keyboard.press('Escape');

            await expect(controls.getAlignmentItems('halign')).toHaveCount(0);
            await expect(horizontal).toBeFocused();
            await expect(controls.getMenuLocator('column')).toBeVisible();
        });

        test('should duplicate a row and undo it separately from typing', async ({
            editor,
            page,
        }) => {
            const table = await editor.yfmTable.getTable(editor.locators.contenteditable);
            const cells = await editor.yfmTable.getCells(table);
            await expect(async () => {
                await editor.press('Home');
                expect((await editor.getWysiwygState()).parentOffset).toBe(0);
            }).toPass({timeout: 5000});
            await editor.pressSequentially('?');
            await cells.first().hover();
            await (await editor.yfmTable.getRowButtons()).first().click();
            await editor.yfmTable.doCellAction('row', 'duplicate-row');

            await expect(cells).toHaveText(['?one', 'two', '?one', 'two', 'three', 'four']);
            await editor.pressSequentially('!');
            await expect(cells.nth(2)).toHaveText('!?one');
            await editor.press('ControlOrMeta+z');
            await expect(cells.nth(2)).toHaveText('?one');
            await editor.press('ControlOrMeta+z');
            await expect(cells).toHaveText(['?one', 'two', 'three', 'four']);
            await editor.press('Shift+ArrowLeft');
            expect(await page.evaluate(() => document.getSelection()?.toString())).toBe('?');
        });

        test('should duplicate a column and keep the original column menu working', async ({
            editor,
        }) => {
            const table = await editor.yfmTable.getTable(editor.locators.contenteditable);
            const cells = await editor.yfmTable.getCells(table);
            await cells.first().hover();
            await (await editor.yfmTable.getColumnButtons()).first().click();
            await editor.yfmTable.doCellAction('column', 'duplicate-column');

            await expect(cells).toHaveText(['one', 'one', 'two', 'three', 'three', 'four']);
            await editor.pressSequentially('!');
            await expect(cells.nth(1)).toHaveText('!one');

            await cells.first().click();
            await cells.first().hover();
            await (await editor.yfmTable.getColumnButtons()).first().click();
            await editor.yfmTable.doCellAction('column', 'remove-column');
            await expect(cells).toHaveText(['!one', 'two', 'three', 'four']);
        });

        test('should remove table', async ({editor}) => {
            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const firstCell = (await editor.yfmTable.getCells(tableLocator)).first();
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await firstCell.hover();
            await rowButton.click();
            await editor.yfmTable.doCellAction('row', 'remove-table');

            await tableLocator.waitFor({state: 'detached'});
        });

        test('should remove first row', async ({editor}) => {
            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const rowsLocator = await editor.yfmTable.getRows(tableLocator);
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await firstCell.hover();
            await rowButton.click();
            await editor.yfmTable.doCellAction('row', 'remove-row');

            await expect(rowsLocator).toHaveCount(1);
            await expect(cellsLocator).toHaveCount(2);
            expect(prepareTexts(await cellsLocator.allInnerTexts())).toStrictEqual([
                'three',
                'four',
            ]);
        });

        test('should add row before first', async ({editor}) => {
            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const rowsLocator = await editor.yfmTable.getRows(tableLocator);
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await firstCell.hover();
            await rowButton.click();
            await editor.yfmTable.doCellAction('row', 'add-row-before');

            await expect(rowsLocator).toHaveCount(3);
            await expect(cellsLocator).toHaveCount(6);
            expect(prepareTexts(await cellsLocator.allInnerTexts())).toStrictEqual([
                'Cell content',
                'Cell content',
                'one',
                'two',
                'three',
                'four',
            ]);
        });

        test('should add row after first', async ({editor}) => {
            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const rowsLocator = await editor.yfmTable.getRows(tableLocator);
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await firstCell.hover();
            await rowButton.click();
            await editor.yfmTable.doCellAction('row', 'add-row-after');

            await expect(rowsLocator).toHaveCount(3);
            await expect(cellsLocator).toHaveCount(6);
            expect(prepareTexts(await cellsLocator.allInnerTexts())).toStrictEqual([
                'one',
                'two',
                'Cell content',
                'Cell content',
                'three',
                'four',
            ]);
        });

        test('should remove first column', async ({editor}) => {
            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const rowsLocator = await editor.yfmTable.getRows(tableLocator);
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const collumnButton = (await editor.yfmTable.getColumnButtons(tableLocator)).first();

            await firstCell.hover();
            await collumnButton.click();
            await editor.yfmTable.doCellAction('column', 'remove-column');

            await expect(rowsLocator).toHaveCount(2);
            await expect(cellsLocator).toHaveCount(2);
            expect(prepareTexts(await cellsLocator.allInnerTexts())).toStrictEqual(['two', 'four']);
        });

        test('should add column before first', async ({editor}) => {
            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const rowsLocator = await editor.yfmTable.getRows(tableLocator);
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const collumnButton = (await editor.yfmTable.getColumnButtons(tableLocator)).first();

            await firstCell.hover();
            await collumnButton.click();
            await editor.yfmTable.doCellAction('column', 'add-column-before');

            await expect(rowsLocator).toHaveCount(2);
            await expect(cellsLocator).toHaveCount(6);
            expect(prepareTexts(await cellsLocator.allInnerTexts())).toStrictEqual([
                'Cell content',
                'one',
                'two',
                'Cell content',
                'three',
                'four',
            ]);
        });

        test('should add column after first', async ({editor}) => {
            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const rowsLocator = await editor.yfmTable.getRows(tableLocator);
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const collumnButton = (await editor.yfmTable.getColumnButtons(tableLocator)).first();

            await firstCell.hover();
            await collumnButton.click();
            await editor.yfmTable.doCellAction('column', 'add-column-after');

            await expect(rowsLocator).toHaveCount(2);
            await expect(cellsLocator).toHaveCount(6);
            expect(prepareTexts(await cellsLocator.allInnerTexts())).toStrictEqual([
                'one',
                'Cell content',
                'two',
                'three',
                'Cell content',
                'four',
            ]);
        });

        /**
         * chromium and webkit have different number of \n at the end of text
         */
        function prepareTexts(texts: readonly string[]): string[] {
            return texts.map((str) => str.trimEnd());
        }
    });

    test('should hide duplication across merged boundaries @wysiwyg', async ({mount, editor}) => {
        await mount(
            <Playground
                initial={dd`
                    #|
                    || A | B | C ||
                    || D | > | E ||
                    || F | G | ^ ||
                    |#
                `}
            />,
        );
        const table = await editor.yfmTable.getTable(editor.locators.contenteditable);
        const cells = await editor.yfmTable.getCells(table);
        await editor.yfmTable.focusCellByText('D', table);
        await cells.nth(3).hover();
        await (await editor.yfmTable.getRowButtons()).first().click();
        await expect(editor.yfmTable.getMenuLocator('row')).toBeVisible();
        await expect(editor.yfmTable.getCellActionLocator('row', 'duplicate-row')).toHaveCount(0);
        await editor.yfmTable.closeMenu('row');

        await editor.yfmTable.focusCellByText('A', table);
        await cells.first().hover();
        await (await editor.yfmTable.getColumnButtons()).first().click();
        await expect(editor.yfmTable.getMenuLocator('column')).toBeVisible();
        await expect(
            editor.yfmTable.getCellActionLocator('column', 'duplicate-column'),
        ).toHaveCount(0);
    });

    test.describe('header rows @wysiwyg', () => {
        const yfmMods: YFMMods = {'no-stripe-table': true};

        test('should set header on the first row', async ({
            page,
            wait,
            mount,
            editor,
            expectScreenshot,
        }) => {
            const initial = dd`
            #|
            || one   | two  ||
            || three | four ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const rowsLocator = await editor.yfmTable.getRows(tableLocator);
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await editor.yfmTable.focusFirstCell(tableLocator);
            await firstCell.hover();
            await rowButton.click();
            await editor.yfmTable.doCellAction('row', 'header-toggle');

            await expect(rowsLocator.nth(0)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(1)).not.toHaveAttribute('data-header', 'true');

            await editor.focus();
            await page.keyboard.press('Escape');
            await editor.blur();

            await page.mouse.move(-50, -50);
            await wait.timeout(500);
            await expectScreenshot();
        });

        test('should unset header on the first row', async ({
            page,
            wait,
            mount,
            editor,
            expectScreenshot,
        }) => {
            const initial = dd`
            #|
            |:{header-rows="1"}
            || one   | two  ||
            || three | four ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const rowsLocator = await editor.yfmTable.getRows(tableLocator);
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await expect(rowsLocator.nth(0)).toHaveAttribute('data-header', 'true');

            await editor.yfmTable.focusFirstCell(tableLocator);
            await firstCell.hover();
            await rowButton.click();
            await editor.yfmTable.doCellAction('row', 'header-toggle');

            await expect(rowsLocator.nth(0)).not.toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(1)).not.toHaveAttribute('data-header', 'true');

            await editor.focus();
            await page.keyboard.press('Escape');
            await editor.blur();

            await page.mouse.move(-50, -50);
            await wait.timeout(500);
            await expectScreenshot();
        });

        test('should make 2nd row a header when rowspan from row 0 covers row 1', async ({
            wait,
            mount,
            editor,
        }) => {
            const initial = dd`
            #|
            |:{header-rows="1"}
            || one   | two ||
            ||::{valign="bottom"} three | ^ ||
            || five  | six ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const rowsLocator = await editor.yfmTable.getRows(tableLocator);
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await expect(rowsLocator.nth(0)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(1)).not.toHaveAttribute('data-header', 'true');

            await editor.yfmTable.focusFirstCell(tableLocator);

            // hover the first cell of row 1 (column 0)
            await cellsLocator.nth(2).hover();
            await wait.timeout(200);
            await rowButton.click();
            await editor.yfmTable.doCellAction('row', 'header-toggle');

            await expect(rowsLocator.nth(0)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(1)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(2)).not.toHaveAttribute('data-header', 'true');
            await expect(cellsLocator.nth(2)).toHaveCSS('vertical-align', 'bottom');
        });

        test('should make all rows header when first cell rowspan covers entire table', async ({
            page,
            wait,
            mount,
            editor,
            expectScreenshot,
        }) => {
            const initial = dd`
            #|
            || one | two  ||
            || ^   | four ||
            || ^   | six  ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const rowsLocator = await editor.yfmTable.getRows(tableLocator);
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await editor.yfmTable.focusFirstCell(tableLocator);
            await firstCell.hover();
            await rowButton.click();
            await editor.yfmTable.doCellAction('row', 'header-toggle');

            await expect(rowsLocator.nth(0)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(1)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(2)).toHaveAttribute('data-header', 'true');

            await editor.focus();
            await page.keyboard.press('Escape');
            await editor.blur();

            await page.mouse.move(-50, -50);
            await wait.timeout(500);
            await expectScreenshot();
        });

        test('should unset header for current and all subsequent header rows', async ({
            wait,
            mount,
            editor,
        }) => {
            const initial = dd`
            #|
            |:{header-rows="3"}
            || one   | two   ||
            || three | four  ||
            || five  | six   ||
            || seven | eight ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const rowsLocator = await editor.yfmTable.getRows(tableLocator);
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();
            const rowMenu = editor.yfmTable.getMenuLocator('row');
            const headerToggle = editor.yfmTable.getCellActionLocator('row', 'header-toggle');

            await expect(rowsLocator.nth(0)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(1)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(2)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(3)).not.toHaveAttribute('data-header', 'true');

            await editor.yfmTable.focusFirstCell(tableLocator);

            // open row menu of row 1 (first cell of row 1 is the 3rd cell overall)
            await cellsLocator.nth(2).hover();
            await wait.timeout(200);
            await rowButton.click();
            await editor.yfmTable.doCellAction('row', 'header-toggle');

            await expect(rowsLocator.nth(0)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(1)).not.toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(2)).not.toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(3)).not.toHaveAttribute('data-header', 'true');

            // re-open row menu of row 1 — header toggle should be hidden now
            await cellsLocator.nth(2).hover();
            await wait.timeout(200);
            await rowButton.click();
            await rowMenu.waitFor({state: 'visible'});
            await expect(headerToggle).toBeHidden();
        });

        test('should shrink header-rows block when inserting a row inside it', async ({
            wait,
            mount,
            editor,
        }) => {
            const initial = dd`
            #|
            |:{header-rows="3"}
            || one   | two   ||
            || three | four  ||
            || five  | six   ||
            || seven | eight ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const rowsLocator = await editor.yfmTable.getRows(tableLocator);
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await expect(rowsLocator.nth(0)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(1)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(2)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(3)).not.toHaveAttribute('data-header', 'true');

            await editor.yfmTable.focusFirstCell(tableLocator);

            // open row menu of row 1 (first cell of row 1 is the 3rd cell overall)
            await cellsLocator.nth(2).hover();
            await wait.timeout(200);
            await rowButton.click();
            await editor.yfmTable.doCellAction('row', 'add-row-before');

            await expect(rowsLocator).toHaveCount(5);
            await expect(rowsLocator.nth(0)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(1)).not.toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(2)).not.toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(3)).not.toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(4)).not.toHaveAttribute('data-header', 'true');
        });

        test('should decrease header-rows count by the number of removed header rows', async ({
            wait,
            mount,
            editor,
        }) => {
            const initial = dd`
            #|
            |:{header-rows="3"}
            || one   | two   ||
            || three | four  ||
            || ^     | six   ||
            || seven | eight ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const rowsLocator = await editor.yfmTable.getRows(tableLocator);
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await expect(rowsLocator.nth(0)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(1)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(2)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(3)).not.toHaveAttribute('data-header', 'true');

            await editor.yfmTable.focusFirstCell(tableLocator);

            // Open row menu of row 2 (first cell of row 2 is the 3rd cell overall)
            await cellsLocator.nth(2).hover();
            await wait.timeout(200);
            await rowButton.click();
            await editor.yfmTable.doCellAction('row', 'remove-row');

            await expect(rowsLocator).toHaveCount(2);
            await expect(rowsLocator.nth(0)).toHaveAttribute('data-header', 'true');
            await expect(rowsLocator.nth(1)).not.toHaveAttribute('data-header', 'true');
        });
    });

    test.describe('disabled cell alignment @wysiwyg', () => {
        test.beforeEach(async ({mount}) => {
            const initial = dd`
            #|
            ||::{halign="end" valign="bottom"} A |::{valign="top"} B ||
            ||::{halign="center"} C | D ||
            |#
            `;
            await mount(
                <Playground
                    initial={initial}
                    tableCellSelection
                    wysiwygConfig={{extensionOptions: {yfmTable: {cellAlignment: false}}}}
                />,
            );
        });

        test('should inherit alignment with the floating plus buttons', async ({editor}) => {
            const controls = editor.yfmTable;
            const table = await controls.getTable(editor.locators.contenteditable);
            const cells = await controls.getCells(table);
            await controls.focusFirstCell(table);

            await controls.clickPlusRow(table);
            await expect(cells.nth(4)).toHaveAttribute('data-halign', 'center');
            await expect(cells.nth(4)).not.toHaveAttribute('data-valign');

            await controls.clickPlusColumn(table);
            await expect(cells).toHaveCount(9);
            await expect(cells.nth(2)).toHaveAttribute('data-valign', 'top');
            await expect(cells.nth(2)).not.toHaveAttribute('data-halign');
        });

        test('should hide alignment actions in row and column menus', async ({editor}) => {
            const controls = editor.yfmTable;
            const table = await controls.getTable(editor.locators.contenteditable);
            for (const type of ['row', 'column'] as const) {
                await controls.openFirstMenu(type, table);
                await expect(controls.getCellActionLocator(type, 'cell-bg-open')).toBeVisible();
                await expect(controls.getCellActionLocator(type, 'cell-valign')).toHaveCount(0);
                await expect(controls.getCellActionLocator(type, 'cell-halign')).toHaveCount(0);
                await controls.closeMenu(type);
            }
        });

        test('should hide alignment actions for selected cells and keep their alignment', async ({
            editor,
        }) => {
            const selection = editor.tableCellSelection;
            const table = selection.getTable('yfm');
            const cell = selection.getCells(table).first();
            await selection.selectCell(cell);
            await selection.openSelectionMenu();
            await expect(selection.getSelectionAction('cell-bg')).toBeVisible();
            await expect(selection.getSelectionAction('cell-valign')).toHaveCount(0);
            await expect(selection.getSelectionAction('cell-halign')).toHaveCount(0);
            await expect(cell).toHaveAttribute('data-halign', 'end');
            await expect(cell).toHaveAttribute('data-valign', 'bottom');
            expect(await editor.getValue()).toContain('::{halign="end" valign="bottom"}');
        });
    });

    test.describe('cell alignment @wysiwyg', () => {
        test('should update the mixed row alignment when the first cell already matches', async ({
            mount,
            editor,
        }) => {
            const initial = '#|\n||::{halign="center"} A | B ||\n|| C | D ||\n|#';
            await mount(<Playground initial={initial} tableCellSelection={false} />);
            const controls = editor.yfmTable;
            const table = await controls.getTable(editor.locators.contenteditable);
            const cells = await controls.getCells(table);
            await controls.openFirstMenu('row', table);
            await controls.openAlignmentMenu('row', 'halign');
            const items = controls.getAlignmentItems('halign');
            const checked = controls.getAlignmentItems('halign', true);
            await expect(items).toHaveText(['Left', 'Center', 'Right']);
            await expect(checked).toHaveCount(0);
            await items.nth(1).click({scroll: 'none'});

            await expect(cells.nth(1)).toHaveAttribute('data-halign', 'center');
            await expect(cells.nth(2)).not.toHaveAttribute('data-halign');
            await expect(controls.getMenuLocator('row')).toBeVisible();
            await expect(checked).toHaveText(['Center']);
        });

        test('should switch between background and alignment menus for a column', async ({
            mount,
            editor,
            expectScreenshot,
        }) => {
            await mount(<Playground initial={'#|\n|| A | B ||\n|| C | D ||\n|#'} />);
            const controls = editor.yfmTable;
            const table = await controls.getTable(editor.locators.contenteditable);
            const cells = await controls.getCells(table);
            await controls.openFirstMenu('column', table);
            const background = await controls.openCellBgPaletteWithKeyboard('column');
            await expect(background).toHaveAttribute('aria-haspopup', 'dialog');
            await expect(background).toHaveAttribute('aria-expanded', 'true');
            await controls.openAlignmentMenu('column', 'valign');
            await expect(controls.cellBgPaletteLocator).toBeHidden();
            await expect(background).toHaveAttribute('aria-expanded', 'false');
            await expectScreenshot({component: controls.alignmentMenus.valign, themes: ['light']});
            await controls.getAlignmentItems('valign').last().click({scroll: 'none', steps: 20});

            await expect(cells.first()).toHaveAttribute('data-valign', 'bottom');
            await expect(cells.nth(2)).toHaveAttribute('data-valign', 'bottom');
            await expect(cells.nth(1)).not.toHaveAttribute('data-valign');
            await expect(controls.getMenuLocator('column')).toBeVisible();
            await expect(controls.getAlignmentItems('valign', true)).toHaveText(['Bottom']);
        });

        test('should undo each alignment separately after choosing both axes in the same row menu', async ({
            mount,
            editor,
            page,
        }) => {
            await mount(<Playground initial={'#|\n|| A | B ||\n|| C | D ||\n|#'} />);
            const controls = editor.yfmTable;
            const table = await controls.getTable(editor.locators.contenteditable);
            const cell = (await controls.getCells(table)).first();
            await controls.openFirstMenu('row', table);
            await controls.openAlignmentMenu('row', 'valign');
            await controls.getAlignmentItems('valign').last().click({scroll: 'none'});
            await controls.openAlignmentMenu('row', 'halign');
            await controls.getAlignmentItems('halign').last().click({scroll: 'none'});
            await expect(cell).toHaveAttribute('data-halign', 'end');
            await expect(cell).toHaveAttribute('data-valign', 'bottom');

            await controls.closeMenu('row');
            await controls.focusFirstCell(table);
            await page.keyboard.press('ControlOrMeta+z');
            await expect(cell).not.toHaveAttribute('data-halign');
            await expect(cell).toHaveAttribute('data-valign', 'bottom');
            await page.keyboard.press('ControlOrMeta+z');
            await expect(cell).not.toHaveAttribute('data-valign');
        });
    });

    test.describe('cell background @wysiwyg', () => {
        const yfmMods: YFMMods = {'no-stripe-table': true};

        test('should set background color on a row', async ({
            page,
            wait,
            mount,
            editor,
            expectScreenshot,
        }) => {
            const initial = dd`
            #|
            || one   | two  ||
            || three | four ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await editor.yfmTable.focusFirstCell(tableLocator);
            await firstCell.hover();
            await rowButton.click();
            await editor.yfmTable.selectCellBg('row', 'Yellow');

            await expect(cellsLocator.nth(0)).toHaveAttribute('data-bg', 'yellow');
            await expect(cellsLocator.nth(1)).toHaveAttribute('data-bg', 'yellow');
            await expect(cellsLocator.nth(2)).not.toHaveAttribute('data-bg');
            await expect(cellsLocator.nth(3)).not.toHaveAttribute('data-bg');

            await editor.yfmTable.closeMenu('row');

            await page.mouse.move(-50, -50);
            await wait.timeout(500);
            await expectScreenshot();
        });

        test('should set background color on a column', async ({
            page,
            wait,
            mount,
            editor,
            expectScreenshot,
        }) => {
            const initial = dd`
            #|
            || one   | two  ||
            || three | four ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const columnButton = (await editor.yfmTable.getColumnButtons(tableLocator)).first();

            await editor.yfmTable.focusFirstCell(tableLocator);
            await firstCell.hover();
            await columnButton.click();
            await editor.yfmTable.selectCellBg('column', 'Blue');

            await expect(cellsLocator.nth(0)).toHaveAttribute('data-bg', 'blue');
            await expect(cellsLocator.nth(2)).toHaveAttribute('data-bg', 'blue');
            await expect(cellsLocator.nth(1)).not.toHaveAttribute('data-bg');
            await expect(cellsLocator.nth(3)).not.toHaveAttribute('data-bg');

            await editor.yfmTable.closeMenu('column');

            await page.mouse.move(-50, -50);
            await wait.timeout(500);
            await expectScreenshot();
        });

        test('should clear background color via No color', async ({mount, editor}) => {
            const initial = dd`
            #|
            ||::{bg="red"}

            one

            | two ||
            || three | four ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await expect(firstCell).toHaveAttribute('data-bg', 'red');

            await editor.yfmTable.focusFirstCell(tableLocator);
            await firstCell.hover();
            await rowButton.click();
            await editor.yfmTable.selectCellBg('row', 'No color');

            await expect(cellsLocator.nth(0)).not.toHaveAttribute('data-bg');
            await expect(cellsLocator.nth(1)).not.toHaveAttribute('data-bg');
        });

        test('should overwrite background color on second selection', async ({mount, editor}) => {
            const initial = dd`
            #|
            || one   | two  ||
            || three | four ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await editor.yfmTable.focusFirstCell(tableLocator);
            await firstCell.hover();
            await rowButton.click();
            await editor.yfmTable.selectCellBg('row', 'Yellow');
            await editor.yfmTable.closeMenu('row');

            await expect(cellsLocator.nth(0)).toHaveAttribute('data-bg', 'yellow');

            await firstCell.hover();
            await rowButton.click();
            await editor.yfmTable.selectCellBg('row', 'Green');

            await expect(cellsLocator.nth(0)).not.toHaveClass(/cell-bg-yellow/);
            await expect(cellsLocator.nth(0)).toHaveAttribute('data-bg', 'green');
            await expect(cellsLocator.nth(1)).toHaveAttribute('data-bg', 'green');
        });

        test('should propagate row background when first cell already has target color', async ({
            mount,
            editor,
        }) => {
            const initial = dd`
            #|
            ||::{bg="yellow"} one   | two  ||
            ||                three | four ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await expect(cellsLocator.nth(0)).toHaveAttribute('data-bg', 'yellow');
            await expect(cellsLocator.nth(1)).not.toHaveAttribute('data-bg');

            await editor.yfmTable.focusFirstCell(tableLocator);
            await firstCell.hover();
            await rowButton.click();
            await editor.yfmTable.selectCellBg('row', 'Yellow');

            await expect(cellsLocator.nth(0)).toHaveAttribute('data-bg', 'yellow');
            await expect(cellsLocator.nth(1)).toHaveAttribute('data-bg', 'yellow');
            await expect(cellsLocator.nth(2)).not.toHaveAttribute('data-bg');
            await expect(cellsLocator.nth(3)).not.toHaveAttribute('data-bg');
        });

        test('should propagate column background when first cell already has target color', async ({
            mount,
            editor,
        }) => {
            const initial = dd`
            #|
            ||::{bg="blue"} one   | two  ||
            ||              three | four ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const columnButton = (await editor.yfmTable.getColumnButtons(tableLocator)).first();

            await expect(cellsLocator.nth(0)).toHaveAttribute('data-bg', 'blue');
            await expect(cellsLocator.nth(2)).not.toHaveAttribute('data-bg');

            await editor.yfmTable.focusFirstCell(tableLocator);
            await firstCell.hover();
            await columnButton.click();
            await editor.yfmTable.selectCellBg('column', 'Blue');

            await expect(cellsLocator.nth(0)).toHaveAttribute('data-bg', 'blue');
            await expect(cellsLocator.nth(2)).toHaveAttribute('data-bg', 'blue');
            await expect(cellsLocator.nth(1)).not.toHaveAttribute('data-bg');
            await expect(cellsLocator.nth(3)).not.toHaveAttribute('data-bg');
        });

        test('should apply column color independently from row color', async ({
            page,
            wait,
            mount,
            editor,
            expectScreenshot,
        }) => {
            const initial = dd`
            #|
            || a | b | c ||
            || d | e | f ||
            || g | h | i ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();
            const columnButton = (await editor.yfmTable.getColumnButtons(tableLocator)).first();

            await editor.yfmTable.focusFirstCell(tableLocator);

            // Paint first row yellow-light
            await firstCell.hover();
            await rowButton.click();
            await editor.yfmTable.selectCellBg('row', 'Light yellow');
            await editor.yfmTable.closeMenu('row');

            // Paint first column blue-light (overwrites cell[0][0])
            await firstCell.hover();
            await columnButton.click();
            await editor.yfmTable.selectCellBg('column', 'Light blue');

            // cell[0][0] — overwritten to blue-light
            await expect(cellsLocator.nth(0)).toHaveAttribute('data-bg', 'blue-light');
            // cell[0][1] and [0][2] — still yellow-light from row paint
            await expect(cellsLocator.nth(1)).toHaveAttribute('data-bg', 'yellow-light');
            await expect(cellsLocator.nth(2)).toHaveAttribute('data-bg', 'yellow-light');
            // cell[1][0] and [2][0] — blue-light from column paint
            await expect(cellsLocator.nth(3)).toHaveAttribute('data-bg', 'blue-light');
            await expect(cellsLocator.nth(6)).toHaveAttribute('data-bg', 'blue-light');

            await editor.yfmTable.closeMenu('column');

            await page.mouse.move(-50, -50);
            await wait.timeout(500);
            await expectScreenshot();
        });

        test('should persist background color in markdown markup', async ({
            wait,
            mount,
            editor,
            page,
        }) => {
            const initial = dd`
            #|
            || one   | two  ||
            || three | four ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await editor.yfmTable.focusFirstCell(tableLocator);
            await firstCell.hover();
            await rowButton.click();
            await editor.yfmTable.selectCellBg('row', 'Red');
            await editor.yfmTable.closeMenu('row');

            await wait.timeout(500);

            const markupText = await page.locator('.playground__markup').textContent();
            expect(markupText).toContain('::{bg="red"}');
        });

        test('should render preloaded background colors from markdown', async ({
            page,
            wait,
            mount,
            editor,
            expectScreenshot,
        }) => {
            const initial = dd`
            #|
            ||

            No color

            |::{bg="yellow-light"}

            Light yellow

            |::{bg="red-light"}

            Light red

            |::{bg="purple-light"}

            Light purple

            |::{bg="blue-light"}

            Light blue

            |::{bg="green-light"}

            Light green

            ||
            ||::{bg="grey"}

            Grey

            |::{bg="yellow"}

            Yellow

            |::{bg="red"}

            Red

            |::{bg="purple"}

            Purple

            |::{bg="blue"}

            Blue

            |::{bg="green"}

            Green

            ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);

            await expect(cellsLocator.nth(0)).not.toHaveAttribute('data-bg');
            await expect(cellsLocator.nth(1)).toHaveAttribute('data-bg', 'yellow-light');
            await expect(cellsLocator.nth(2)).toHaveAttribute('data-bg', 'red-light');
            await expect(cellsLocator.nth(3)).toHaveAttribute('data-bg', 'purple-light');
            await expect(cellsLocator.nth(4)).toHaveAttribute('data-bg', 'blue-light');
            await expect(cellsLocator.nth(5)).toHaveAttribute('data-bg', 'green-light');
            await expect(cellsLocator.nth(6)).toHaveAttribute('data-bg', 'grey');
            await expect(cellsLocator.nth(7)).toHaveAttribute('data-bg', 'yellow');
            await expect(cellsLocator.nth(8)).toHaveAttribute('data-bg', 'red');
            await expect(cellsLocator.nth(9)).toHaveAttribute('data-bg', 'purple');
            await expect(cellsLocator.nth(10)).toHaveAttribute('data-bg', 'blue');
            await expect(cellsLocator.nth(11)).toHaveAttribute('data-bg', 'green');

            await page.mouse.move(-50, -50);
            await wait.timeout(500);
            await expectScreenshot();
        });

        test('should inherit bg and alignment when adding row after', async ({mount, editor}) => {
            const initial = dd`
            #|
            ||::{bg="yellow" halign="end"} one |::{bg="blue" valign="bottom"} two ||
            ||::{bg="green"} three | four ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);

            await editor.yfmTable.openFirstMenu('row', tableLocator);
            await editor.yfmTable.doCellAction('row', 'add-row-after');

            await expect(cellsLocator).toHaveCount(6);
            await expect(cellsLocator.nth(2)).toHaveAttribute('data-bg', 'yellow');
            await expect(cellsLocator.nth(3)).toHaveAttribute('data-bg', 'blue');
            await expect(cellsLocator.nth(2)).toHaveAttribute('data-halign', 'end');
            await expect(cellsLocator.nth(3)).toHaveAttribute('data-valign', 'bottom');
            await expect(cellsLocator.nth(4)).toHaveAttribute('data-bg', 'green');
            await expect(cellsLocator.nth(5)).not.toHaveAttribute('data-bg');
        });

        test('should inherit bg when adding row before', async ({wait, mount, editor}) => {
            const initial = dd`
            #|
            ||::{bg="yellow"} one  |::{bg="blue"} two ||
            ||::{bg="green"} three | four             ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const rowButton = (await editor.yfmTable.getRowButtons(tableLocator)).first();

            await editor.yfmTable.focusFirstCell(tableLocator);
            await cellsLocator.nth(2).hover(); // second row
            await wait.timeout(200);
            await rowButton.click();
            await editor.yfmTable.doCellAction('row', 'add-row-before');

            await expect(cellsLocator).toHaveCount(6);
            await expect(cellsLocator.nth(0)).toHaveAttribute('data-bg', 'yellow');
            await expect(cellsLocator.nth(1)).toHaveAttribute('data-bg', 'blue');
            await expect(cellsLocator.nth(2)).toHaveAttribute('data-bg', 'green');
            await expect(cellsLocator.nth(3)).not.toHaveAttribute('data-bg');
            await expect(cellsLocator.nth(4)).toHaveAttribute('data-bg', 'green');
            await expect(cellsLocator.nth(5)).not.toHaveAttribute('data-bg');
        });

        test('should inherit bg when adding column after', async ({wait, mount, editor}) => {
            const initial = dd`
            #|
            ||::{bg="yellow"} one  |::{bg="blue"} two ||
            ||::{bg="green"} three | four             ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const firstCell = cellsLocator.first();
            const columnButton = (await editor.yfmTable.getColumnButtons(tableLocator)).first();

            await editor.yfmTable.focusFirstCell(tableLocator);
            await firstCell.hover(); // first column
            await wait.timeout(200);
            await columnButton.click();
            await editor.yfmTable.doCellAction('column', 'add-column-after');

            await expect(cellsLocator).toHaveCount(6);
            await expect(cellsLocator.nth(0)).toHaveAttribute('data-bg', 'yellow');
            await expect(cellsLocator.nth(1)).toHaveAttribute('data-bg', 'yellow');
            await expect(cellsLocator.nth(2)).toHaveAttribute('data-bg', 'blue');
            await expect(cellsLocator.nth(3)).toHaveAttribute('data-bg', 'green');
            await expect(cellsLocator.nth(4)).toHaveAttribute('data-bg', 'green');
            await expect(cellsLocator.nth(5)).not.toHaveAttribute('data-bg');
        });

        test('should inherit bg and alignment when adding column before', async ({
            wait,
            mount,
            editor,
        }) => {
            const initial = dd`
            #|
            ||::{bg="yellow"} one |::{bg="blue" valign="center"} two ||
            ||::{bg="green"} three |::{halign="start"} four ||
            |#
            `;

            await mount(<Playground initial={initial} yfmMods={yfmMods} />);

            const tableLocator = (
                await editor.yfmTable.getTable(editor.locators.contenteditable)
            ).first();
            const cellsLocator = await editor.yfmTable.getCells(tableLocator);
            const columnButton = (await editor.yfmTable.getColumnButtons(tableLocator)).first();

            await editor.yfmTable.focusFirstCell(tableLocator);
            await cellsLocator.nth(1).hover(); // second column
            await wait.timeout(200);
            await columnButton.click();
            await editor.yfmTable.doCellAction('column', 'add-column-before');

            await expect(cellsLocator).toHaveCount(6);
            await expect(cellsLocator.nth(1)).toHaveAttribute('data-valign', 'center');
            await expect(cellsLocator.nth(4)).toHaveAttribute('data-halign', 'start');
            await expect(cellsLocator.nth(0)).toHaveAttribute('data-bg', 'yellow');
            await expect(cellsLocator.nth(1)).toHaveAttribute('data-bg', 'blue');
            await expect(cellsLocator.nth(2)).toHaveAttribute('data-bg', 'blue');
            await expect(cellsLocator.nth(3)).toHaveAttribute('data-bg', 'green');
            await expect(cellsLocator.nth(4)).not.toHaveAttribute('data-bg');
            await expect(cellsLocator.nth(5)).not.toHaveAttribute('data-bg');
        });
    });
});
