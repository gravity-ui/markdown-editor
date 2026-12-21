import {ThemeProvider} from '@gravity-ui/uikit';

import {expect, test} from 'playwright/core';

import {TableCellSelection} from '../utils/table-cell-test-editors';

const markup = '#|\n|| A1 | B1 | C1 ||\n|| A2 | B2 | C2 ||\n|| A3 | B3 | C3 ||\n|#';
const mixedMarkup = '#|\n||::{bg="yellow"} A1 | > | C1 ||\n|| A2 | B2 | C2 ||\n|#';
const scrollingMarkup = `${markup}\n\n${'A paragraph below the table.\n\n'.repeat(20)}`;

test.describe('Table cell controls @wysiwyg', () => {
    test('should show ordered actions for one cell inside the editor', async ({
        mount,
        editor,
        expectScreenshot,
    }) => {
        await mount(<TableCellSelection initialMarkup={markup} />);
        const table = editor.tableCellSelection.getTable('yfm');
        const cells = editor.tableCellSelection.getCells(table);
        await editor.tableCellSelection.selectCell(cells.nth(4));
        await expect(editor.tableCellSelection.selectionButton).toHaveAccessibleName(
            'Cell actions',
        );
        await editor.tableCellSelection.openSelectionMenu();
        await expect(editor.tableCellSelection.getSelectionMenuItems()).toHaveText([
            'Background color',
            'Vertical alignment',
            'Horizontal alignment',
            'Add row before',
            'Add column before',
            'Add row after',
            'Add column after',
            'Clear cell',
            'Remove row',
            'Remove column',
        ]);
        await expect(editor.tableCellSelection.getSelectedCells(table)).toHaveCount(1);
        await expectScreenshot({
            component: editor.tableCellSelection.selectionMenu,
            themes: ['light'],
        });
    });

    test('should use the singular clear label for one merged cell', async ({mount, editor}) => {
        await mount(<TableCellSelection initialMarkup={'#|\n|| A | B ||\n|| ^ | C ||\n|#'} />);
        const table = editor.tableCellSelection.getTable('yfm');
        const cell = editor.tableCellSelection.getCells(table).first();
        await expect(cell).toHaveAttribute('rowspan', '2');
        await editor.tableCellSelection.selectCell(cell);
        await editor.tableCellSelection.openSelectionMenu();
        await expect(editor.tableCellSelection.getSelectionAction('clear-cells')).toHaveText(
            'Clear cell',
        );
    });

    for (const selection of [
        {name: 'rows', first: 3, last: 8, action: 'row', hidden: 'column', label: 'Remove rows'},
        {
            name: 'columns',
            first: 1,
            last: 8,
            action: 'column',
            hidden: 'row',
            label: 'Remove columns',
        },
    ]) {
        test(`should offer only ${selection.name} removal for complete ${selection.name}`, async ({
            mount,
            editor,
        }) => {
            await mount(<TableCellSelection initialMarkup={markup} />);
            const cells = editor.tableCellSelection.getCells(
                editor.tableCellSelection.getTable('yfm'),
            );
            await editor.tableCellSelection.selectCells(
                cells.nth(selection.first),
                cells.nth(selection.last),
            );
            await editor.tableCellSelection.openSelectionMenu();
            await expect(
                editor.tableCellSelection.getSelectionAction(`remove-${selection.action}`),
            ).toHaveText(selection.label);
            await expect(
                editor.tableCellSelection.getSelectionAction(`remove-${selection.hidden}`),
            ).toHaveCount(0);
            await expect(editor.tableCellSelection.getSelectionAction('remove-table')).toHaveCount(
                0,
            );
        });
    }

    test('should merge and split nested cells', async ({mount, editor, expectScreenshot}) => {
        await mount(
            <TableCellSelection
                initialMarkup={'#|\n|| Outer |\n\n#|\n|| A | > | B | > ||\n|#\n\n||\n|#'}
            />,
        );
        const controls = editor.tableCellSelection;
        const inner = controls.getNestedTable(controls.getTable('yfm'));
        const cells = controls.getCells(inner);
        await controls.selectCells(cells.first(), cells.last());
        await controls.openSelectionMenu();
        await expect(controls.getSelectionMenuItems()).toHaveText([
            'Background color',
            'Vertical alignment',
            'Horizontal alignment',
            'Merge cells',
            'Split cells',
            'Add row before',
            'Add column before',
            'Add row after',
            'Add column after',
            'Clear cells',
            'Remove table',
        ]);
        await expectScreenshot({component: controls.selectionMenu, themes: ['light']});
        await controls.getSelectionAction('merge-cells').click();
        await controls.openSelectionMenu();
        await expect(controls.getSelectionAction('merge-cells')).toHaveCount(0);
        await controls.getSelectionAction('split-cells').click();
        await expect(controls.getSelectedCells(inner)).toHaveCount(4);
        await expect(controls.selectionMenu).toBeHidden();
        await expect(editor.locators.contenteditable).toBeFocused();
    });

    test('should show mixed backgrounds and preserve selection after a color change', async ({
        mount,
        editor,
    }) => {
        await mount(<TableCellSelection initialMarkup={mixedMarkup} />);
        const table = editor.tableCellSelection.getTable('yfm');
        const cells = editor.tableCellSelection.getCells(table);
        await editor.tableCellSelection.selectCells(cells.first(), cells.nth(1));
        await editor.tableCellSelection.openSelectionPalette();
        await expect(editor.tableCellSelection.getSelectionMenuItems()).toContainText([
            'Background color',
            'Merge cells',
            'Split cells',
            'Add row before',
        ]);
        await expect(editor.tableCellSelection.getSelectedBackgroundSwatches()).toHaveCount(0);
        await editor.tableCellSelection.getBackgroundSwatch('Red').click({scroll: 'none'});
        await expect(editor.tableCellSelection.selectionMenu).toBeHidden();
        await expect(editor.locators.contenteditable).toBeFocused();
        await expect(editor.tableCellSelection.getSelectedCells(table)).toHaveCount(2);
        await editor.tableCellSelection.openSelectionPalette();
        await expect(editor.tableCellSelection.getBackgroundSwatch('Red')).toHaveAttribute(
            'aria-pressed',
            'true',
        );
        await editor.tableCellSelection.getBackgroundSwatch('No color').press('Enter');
        await editor.tableCellSelection.openSelectionPalette();
        await expect(editor.tableCellSelection.getBackgroundSwatch('No color')).toHaveAttribute(
            'aria-pressed',
            'true',
        );
    });

    test('should apply vertical alignment with the keyboard and undo it for the whole selection', async ({
        mount,
        editor,
        page,
    }) => {
        await mount(<TableCellSelection initialMarkup={mixedMarkup} />);
        const controls = editor.tableCellSelection;
        const table = controls.getTable('yfm');
        const cells = controls.getCells(table);
        await controls.selectCells(cells.first(), cells.nth(1));
        await controls.openSelectionMenu();
        await controls.getSelectionAction('cell-valign').press('Enter');
        const items = editor.yfmTable.getAlignmentItems('valign');
        await expect(items).toHaveText(['Top', 'Middle', 'Bottom']);
        await expect(editor.yfmTable.getAlignmentItems('valign', true)).toHaveText(['Top']);
        await expect(items.first()).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(items.nth(1)).toBeFocused();
        await page.keyboard.press('Space');

        await expect(controls.selectionMenu).toBeHidden();
        await expect(items).toHaveCount(0);
        await expect(editor.locators.contenteditable).toBeFocused();
        await expect(controls.getSelectedCells(table)).toHaveText(['A1', 'C1']);
        await expect(cells.first()).toHaveAttribute('data-valign', 'center');
        await expect(cells.nth(1)).toHaveAttribute('data-valign', 'center');
        await expect(cells.nth(2)).not.toHaveAttribute('data-valign');

        await page.keyboard.press('ControlOrMeta+z');
        await expect(cells.first()).not.toHaveAttribute('data-valign');
        await expect(cells.nth(1)).not.toHaveAttribute('data-valign');
    });

    test('should open the three formatting submenus on the left in RTL', async ({
        mount,
        editor,
        expectScreenshot,
    }) => {
        await mount(
            <ThemeProvider direction="rtl" scoped>
                <TableCellSelection initialMarkup={markup} viewWidth={560} />
            </ThemeProvider>,
            {rootStyle: {marginInline: 'auto'}},
        );
        const controls = editor.tableCellSelection;
        const cells = controls.getCells(controls.getTable('yfm'));
        await controls.selectCell(cells.nth(4));
        await controls.openSelectionMenu();
        await expectScreenshot({component: controls.selectionMenu, themes: ['light']});

        const menuLeft = await controls.selectionMenu.evaluate(
            (menu) => menu.getBoundingClientRect().left,
        );
        for (const [action, submenu] of [
            ['cell-bg', editor.yfmTable.cellBgPaletteLocator],
            ['cell-valign', editor.yfmTable.alignmentMenus.valign],
            ['cell-halign', editor.yfmTable.alignmentMenus.halign],
        ] as const) {
            await controls.getSelectionAction(action).hover({scroll: 'none'});
            await expect(submenu).toBeVisible();
            await expect
                .poll(() => submenu.evaluate((menu) => menu.getBoundingClientRect().right))
                .toBeLessThanOrEqual(menuLeft);
        }
    });

    test('should show Right first in RTL and write the default horizontal alignment explicitly', async ({
        mount,
        editor,
        expectScreenshot,
    }) => {
        await mount(
            <ThemeProvider direction="rtl" scoped>
                <TableCellSelection initialMarkup={markup} />
            </ThemeProvider>,
        );
        const controls = editor.tableCellSelection;
        const cell = controls.getCells(controls.getTable('yfm')).first();
        await controls.selectCell(cell);
        await controls.openSelectionMenu();
        await controls.getSelectionAction('cell-halign').click({scroll: 'none'});
        const items = editor.yfmTable.getAlignmentItems('halign');
        await expect(items).toHaveText(['Right', 'Center', 'Left']);
        await expect(editor.yfmTable.getAlignmentItems('halign', true)).toHaveText(['Right']);
        await expectScreenshot({
            component: editor.yfmTable.alignmentMenus.halign,
            themes: ['light'],
        });
        await expect(cell).not.toHaveAttribute('data-halign');
        await items.first().click({scroll: 'none'});
        await expect(cell).toHaveAttribute('data-halign', 'start');
        await expect(controls.selectionMenu).toBeHidden();
    });

    test('should insert one row and type at the selected left column', async ({
        mount,
        editor,
        page,
    }) => {
        const initial =
            '#|\n|| A1 | B1 | C1 ||\n|| A2 |::{halign="end" valign="bottom"} B2 | C2 ||\n|| A3 | B3 | C3 ||\n|#';
        await mount(<TableCellSelection initialMarkup={initial} />);
        const table = editor.tableCellSelection.getTable('yfm');
        const cells = editor.tableCellSelection.getCells(table);
        await editor.tableCellSelection.selectCells(cells.nth(4), cells.nth(8));
        await editor.tableCellSelection.openSelectionMenu();
        await editor.tableCellSelection.getSelectionAction('add-row-before').click();
        await expect(cells).toHaveCount(12);
        await expect(editor.tableCellSelection.selectionButton).toHaveCount(0);
        await expect(editor.locators.contenteditable).toBeFocused();
        await page.keyboard.type('New');
        await expect(cells.nth(4)).toHaveText('New');
        await expect(cells.nth(4)).toHaveAttribute('data-halign', 'end');
        await expect(cells.nth(4)).toHaveAttribute('data-valign', 'bottom');
    });

    test('should close the menu with Escape and leave cell selection until a second Escape', async ({
        mount,
        editor,
        page,
    }) => {
        await mount(<TableCellSelection initialMarkup={markup} />);
        const table = editor.tableCellSelection.getTable('yfm');
        const cells = editor.tableCellSelection.getCells(table);
        await editor.tableCellSelection.selectCells(cells.first(), cells.nth(4));
        await editor.tableCellSelection.openSelectionMenu();
        await page.keyboard.press('Escape');
        await expect(editor.tableCellSelection.selectionMenu).toBeHidden();
        await expect(editor.locators.contenteditable).toBeFocused();
        await expect(editor.tableCellSelection.getSelectedCells(table)).toHaveCount(4);
        await page.keyboard.press('Escape');
        await expect(editor.tableCellSelection.getSelectedCells(table)).toHaveCount(0);
    });

    test('should leave focus on an outside input after dismissing the menu', async ({
        mount,
        editor,
        page,
    }) => {
        await mount(
            <div>
                <input aria-label="Outside editor" />
                <TableCellSelection initialMarkup={markup} />
            </div>,
        );
        const cells = editor.tableCellSelection.getCells(editor.tableCellSelection.getTable('yfm'));
        await editor.tableCellSelection.selectCells(cells.first(), cells.nth(4));
        await editor.tableCellSelection.openSelectionMenu();
        const input = page.getByRole('textbox', {name: 'Outside editor'});
        await input.click();
        await expect(editor.tableCellSelection.selectionMenu).toBeHidden();
        await expect(input).toBeFocused();
    });

    test('should show the control only after releasing the selection drag', async ({
        mount,
        editor,
        page,
    }) => {
        await mount(<TableCellSelection initialMarkup={markup} />);
        const table = editor.tableCellSelection.getTable('yfm');
        const cells = editor.tableCellSelection.getCells(table);
        await editor.tableCellSelection.startDrag(cells.first(), cells.nth(4));
        await expect(editor.tableCellSelection.getSelectedCells(table)).toHaveCount(4);
        await expect(editor.tableCellSelection.selectionButton).toBeHidden();
        await page.mouse.up();
        await expect(editor.tableCellSelection.selectionButton).toBeVisible();
        await expect(editor.tableCellSelection.selectionMenu).toBeHidden();
    });

    test('should remove only the selected nested table', async ({mount, editor}) => {
        await mount(
            <TableCellSelection
                initialMarkup={'#|\n|| Outer |\n\n#|\n|| Inner A | Inner B ||\n|#\n\n||\n|#'}
            />,
        );
        const outer = editor.tableCellSelection.getTable('yfm');
        const inner = editor.tableCellSelection.getNestedTable(outer);
        const cells = editor.tableCellSelection.getCells(inner);
        await editor.tableCellSelection.selectCells(cells.first(), cells.last());
        await expect(editor.tableCellSelection.selectionButton).toHaveCount(1);
        await editor.tableCellSelection.openSelectionMenu();
        await expect(editor.tableCellSelection.getSelectionAction('remove-row')).toHaveCount(0);
        await expect(editor.tableCellSelection.getSelectionAction('remove-column')).toHaveCount(0);
        await editor.tableCellSelection.getSelectionAction('remove-table').click();
        await expect(inner).toHaveCount(0);
        await expect(outer).toHaveCount(1);
        await expect(outer).toContainText('Outer');
        await expect(editor.locators.contenteditable).toBeFocused();
    });

    test('should close on container scroll and restore only the button after hidden selection returns', async ({
        mount,
        editor,
    }) => {
        await mount(
            <TableCellSelection
                scrollHeight={300}
                viewWidth={640}
                initialMarkup={scrollingMarkup}
            />,
        );
        const table = editor.tableCellSelection.getTable('yfm');
        const cells = editor.tableCellSelection.getCells(table);
        await editor.tableCellSelection.selectCells(cells.first(), cells.last());
        await editor.tableCellSelection.openSelectionMenu();
        await editor.tableCellSelection.scrollBy(20);
        await expect(editor.tableCellSelection.selectionMenu).toBeHidden();
        await expect(editor.tableCellSelection.selectionButton).toBeVisible();
        await editor.tableCellSelection.scrollBy(500);
        await expect(editor.tableCellSelection.selectionButton).toBeHidden();
        await expect(editor.tableCellSelection.getSelectedCells(table)).toHaveCount(9);
        await editor.tableCellSelection.scrollBy(-1000);
        await expect(editor.tableCellSelection.selectionButton).toBeVisible();
        await expect(editor.tableCellSelection.selectionMenu).toBeHidden();
    });

    test('should close on page scroll without returning focus to the editor', async ({
        mount,
        editor,
        page,
    }) => {
        await page.setViewportSize({width: 800, height: 500});
        await mount(<TableCellSelection initialMarkup={scrollingMarkup} viewWidth={740} />);
        const cells = editor.tableCellSelection.getCells(editor.tableCellSelection.getTable('yfm'));
        await editor.tableCellSelection.selectCells(cells.first(), cells.last());
        await editor.tableCellSelection.openSelectionMenu();
        const menuItem = editor.tableCellSelection.getSelectionAction('add-row-before');
        await menuItem.focus();
        await expect(menuItem).toBeFocused();
        await page.evaluate(() => window.scrollBy(0, 25));
        await expect(editor.tableCellSelection.selectionMenu).toBeHidden();
        await expect(editor.locators.contenteditable).not.toBeFocused();
        await page.evaluate(() => window.scrollBy(0, 500));
        await expect(editor.tableCellSelection.selectionButton).toBeHidden();
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect(editor.tableCellSelection.selectionButton).toBeVisible();
        await expect(editor.tableCellSelection.selectionMenu).toBeHidden();
    });

    test('should follow horizontal scrolling inside the table and restore only the button', async ({
        mount,
        editor,
    }) => {
        await mount(
            <TableCellSelection
                initialMarkup={
                    '#|\n|| First | Second | Third | Fourth | Fifth | Sixth | Seventh | Eighth ||\n|#'
                }
                viewWidth={360}
            />,
        );
        const table = editor.tableCellSelection.getTable('yfm');
        const cells = editor.tableCellSelection.getCells(table);
        await expect(table).toHaveCSS('overflow-x', 'auto');
        expect(
            await table.evaluate((element) => element.scrollWidth - element.clientWidth),
        ).toBeGreaterThan(200);
        await editor.tableCellSelection.selectCell(cells.first());
        await expect(editor.tableCellSelection.selectionButton).toBeVisible();
        const initialLeft = await editor.tableCellSelection.selectionButton.evaluate(
            (element) => element.getBoundingClientRect().left,
        );
        await editor.tableCellSelection.openSelectionMenu();

        await editor.tableCellSelection.scrollTableBy(table, 20);
        await expect(editor.tableCellSelection.selectionMenu).toBeHidden();
        await expect(editor.tableCellSelection.selectionButton).toBeVisible();
        await expect
            .poll(() =>
                editor.tableCellSelection.selectionButton.evaluate(
                    (element) => element.getBoundingClientRect().left,
                ),
            )
            .toBeCloseTo(initialLeft - 20, 0);

        await editor.tableCellSelection.scrollTableBy(table, 10000);
        await expect(editor.tableCellSelection.selectionButton).toBeHidden();
        await expect(editor.tableCellSelection.getSelectedCells(table)).toHaveCount(1);
        await editor.tableCellSelection.scrollTableBy(table, -10000);
        await expect(editor.tableCellSelection.selectionButton).toBeVisible();
        await expect(editor.tableCellSelection.selectionMenu).toBeHidden();
    });

    test('should follow the selected cell when content above the editor grows', async ({
        mount,
        editor,
        page,
    }) => {
        await mount(
            <div style={{height: '100vh', overflow: 'hidden'}}>
                <div data-qa="spacer" />
                <TableCellSelection initialMarkup={markup} />
            </div>,
        );
        const table = editor.tableCellSelection.getTable('yfm');
        const cell = editor.tableCellSelection.getCells(table).first();
        await editor.tableCellSelection.selectCell(cell);
        const button = editor.tableCellSelection.selectionButton;
        await button.click({trial: true, scroll: 'none'});
        const top = (element: Element) => element.getBoundingClientRect().top;
        const cellTop = await cell.evaluate(top);
        const buttonTop = () => button.evaluate(top);
        await expect.poll(buttonTop).toBeCloseTo(cellTop + 1, 0);

        await page.getByTestId('spacer').evaluate((el) => el.style.setProperty('height', '60px'));
        const movedTop = await cell.evaluate(top);
        expect(movedTop - cellTop).toBe(60);
        await expect.poll(buttonTop).toBeCloseTo(movedTop + 1, 0);
    });

    test('should reposition the control after a container resize', async ({mount, editor}) => {
        await mount(
            <TableCellSelection scrollHeight={300} viewWidth={640} initialMarkup={markup} />,
        );
        const cells = editor.tableCellSelection.getCells(editor.tableCellSelection.getTable('yfm'));
        await editor.tableCellSelection.selectCells(cells.first(), cells.last());
        await expect(editor.tableCellSelection.selectionButton).toBeVisible();
        await editor.tableCellSelection.scrollContainer.evaluate((element) => {
            element.style.setProperty('width', '120px');
        });
        await expect
            .poll(async () => {
                const container = await editor.tableCellSelection.scrollContainer.boundingBox();
                const button = await editor.tableCellSelection.selectionButton.boundingBox();
                return container && button
                    ? button.x + button.width <= container.x + container.width + 1
                    : false;
            })
            .toBe(true);
    });

    test('should keep each control scoped to its editor and remove portals on destroy', async ({
        mount,
        editor,
    }) => {
        const component = await mount(
            <div>
                <TableCellSelection initialMarkup={markup} />
                <TableCellSelection initialMarkup={markup} />
            </div>,
        );
        const first = editor.tableCellSelection.getTable('yfm', 0);
        const second = editor.tableCellSelection.getTable('yfm', 1);
        const firstCells = editor.tableCellSelection.getCells(first);
        const secondCells = editor.tableCellSelection.getCells(second);
        await editor.tableCellSelection.selectCells(firstCells.first(), firstCells.nth(4));
        await editor.tableCellSelection.openSelectionMenu();
        await editor.tableCellSelection.clearSelectedCells();
        await expect.poll(() => editor.tableCellSelection.getCellText(firstCells.first())).toBe('');
        await expect(secondCells.first()).toHaveText('A1');
        await expect(editor.tableCellSelection.getSelectedCells(first)).toHaveCount(4);
        await expect(editor.locators.contenteditable.first()).toBeFocused();
        await first.scrollIntoViewIfNeeded();
        await expect(first).toBeInViewport();
        await expect(editor.tableCellSelection.selectionButton).toBeVisible();
        await editor.tableCellSelection.openSelectionMenu();
        await component.unmount();
        await expect(editor.tableCellSelection.selectionButton).toHaveCount(0);
        await expect(editor.tableCellSelection.selectionMenu).toHaveCount(0);
    });
});
