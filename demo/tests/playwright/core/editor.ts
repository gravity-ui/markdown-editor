import type {MarkdownEditorMode, TabFocusMode} from '@gravity-ui/markdown-editor';
import {SearchQA} from '@gravity-ui/markdown-editor/_/common/search/qa.js';
import type {DataTransferType} from '@gravity-ui/markdown-editor/common/utils';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import type {Expect, Locator, Page} from '@playwright/test';

type YfmTableCellMenuType = 'row' | 'column';
type YfmTableActionKind =
    | 'remove-table'
    | 'remove-column'
    | 'remove-row'
    | 'duplicate-row'
    | 'duplicate-column'
    | 'add-column-before'
    | 'add-column-after'
    | 'add-row-before'
    | 'add-row-after'
    | 'header-toggle'
    | 'cell-valign'
    | 'cell-halign'
    | 'cell-bg-open';

type MarkdownEditorToolbarsLocators = Record<
    'main' | 'additional' | 'selection' | 'commandMenu',
    Locator
>;

class Colorify {
    protected readonly page: Page;
    protected readonly expect: Expect;
    protected readonly editor: Locator;
    protected readonly mainToolbar: Locator;
    protected readonly selectionToolbar: Locator;

    constructor(
        page: Page,
        expect: Expect,
        locators: {toolbars: MarkdownEditorToolbarsLocators} & {editor: Locator},
    ) {
        this.page = page;
        this.expect = expect;
        this.editor = locators.editor;
        this.mainToolbar = locators.toolbars.main;
        this.selectionToolbar = locators.toolbars.selection;
    }
    getMarks(container?: Locator, color?: string) {
        return (container ?? this.page.locator('.ProseMirror')).locator(
            color ? `[data-color="${color}"]` : '.yfm-colorify',
        );
    }

    /**
     * Asserts that the main toolbar color button has the "default" qa attribute.
     */
    async assertMainToolbarColorButtonDefault() {
        const button = this.mainToolbar.getByLabel('Text color');
        await this.expect(button).toHaveAttribute('data-selected-color', 'default');
    }

    /**
     * Asserts that the main toolbar color button does not have the "default" qa attribute.
     */
    async assertMainToolbarColorButtonNotDefault() {
        const button = this.mainToolbar.getByLabel('Text color');
        await this.expect(button).not.toHaveAttribute('data-selected-color', 'default');
    }

    /**
     * Asserts that the selection toolbar color button has the "default" qa attribute.
     */
    async assertSelectionToolbarColorButtonDefault() {
        const button = this.selectionToolbar.getByLabel('Text color');
        await this.expect(button).toHaveAttribute('data-selected-color', 'default');
    }

    /**
     * Asserts that the selection toolbar color button does not have the "default" qa attribute.
     */
    async assertSelectionToolbarColorButtonNotDefault() {
        const button = this.selectionToolbar.getByLabel('Text color');
        await this.expect(button).not.toHaveAttribute('data-selected-color', 'default');
    }
}

class Image {
    protected readonly imageSettingsButton: Locator;
    protected readonly imageSettingsMenu: Locator;
    protected readonly image: Locator;
    private readonly page: Page;

    constructor(page: Page) {
        this.page = page;
        this.imageSettingsButton = page.getByTestId('g-md-image-settings-button');
        this.imageSettingsMenu = page.getByTestId('g-md-image-settings-menu');
        this.image = page.getByTestId('g-md-image');
    }

    getElement(container?: Locator) {
        return (container ? container.locator(this.image) : this.image).locator('img');
    }

    async startDrag() {
        const image = this.getElement();
        await image.scrollIntoViewIfNeeded();
        const box = await image.boundingBox();
        if (!box) throw new Error('Image must be visible');
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        await this.page.mouse.move(x, y);
        await this.page.mouse.down();
        await this.page.mouse.move(x + 30, y + 10, {steps: 6});
    }

    async dropInto(target: Locator) {
        const box = await target.boundingBox();
        if (!box) throw new Error('Drop target must be visible');
        await this.page.mouse.move(box.x + 5, box.y + box.height / 2, {steps: 6});
        await this.page.mouse.up();
    }

    async clickImageSettingsButton() {
        const button = this.imageSettingsButton;
        await button.click();
    }

    async clickImageSettingsMenu(label: string) {
        const button = this.imageSettingsMenu.getByLabel(label);
        await button.click();
    }
}

class Link {
    protected readonly expect: Expect;
    protected readonly form: Locator;

    constructor(page: Page, expect: Expect) {
        this.expect = expect;
        this.form = page.getByTestId('g-md-link-form');
    }

    async assertFormToBeVisible() {
        await this.expect(this.form).toBeVisible();
    }
}

class CodeBlock {
    readonly content: Locator;
    readonly languageSelector: Locator;
    readonly languageList: Locator;
    readonly selectedLanguage: Locator;
    protected readonly codeBlockToolbar: Locator;

    constructor(page: Page, contenteditable: Locator) {
        this.content = contenteditable.locator('pre');
        this.codeBlockToolbar = page.locator('.g-md-code-block-toolbar');
        this.languageSelector = this.codeBlockToolbar.getByRole('combobox');
        this.languageList = this.codeBlockToolbar.getByRole('listbox');
        this.selectedLanguage = this.languageList.getByRole('option', {selected: true});
    }

    async openLanguageSelector() {
        await this.content.click();
        await this.languageSelector.click();
        await this.languageList.waitFor();
    }

    async focusLanguageSelector() {
        await this.content.click();
        await this.languageSelector.focus();
    }

    getToolbarButton(label: string) {
        return this.codeBlockToolbar.getByLabel(label);
    }

    async waitForToolbarVisible() {
        return this.codeBlockToolbar.waitFor({state: 'visible'});
    }

    async waitForToolbarHidden() {
        return this.codeBlockToolbar.waitFor({state: 'hidden'});
    }

    async clickCodeBlockToolbarButton(label: string) {
        await this.getToolbarButton(label).click();
    }
}

class YfmNote {
    protected readonly yfmNoteToolbar: Locator;

    constructor(page: Page) {
        this.yfmNoteToolbar = page.getByTestId('g-md-toolbar-yfm-note');
    }

    async clickYfmNoteToolbarButton(label: string) {
        const button = this.yfmNoteToolbar.getByLabel(label);
        await button.click();
    }
}

class YfmTable {
    readonly buttonPlusRowLocator;
    readonly buttonPlusColumnLocator;
    readonly insertCursor;
    readonly dropCursor;
    readonly dragPreview;
    readonly cellBgPaletteLocator: Locator;
    readonly alignmentMenus;
    private readonly tableLocator;
    private readonly expect: Expect;

    private readonly rowButtonLocator;
    private readonly columnButtonLocator;
    private readonly cellMenus: Readonly<Record<YfmTableCellMenuType, Locator>>;
    private readonly cellMenuActions: Readonly<Record<YfmTableActionKind, Locator>>;

    constructor(page: Page, expect: Expect) {
        this.expect = expect;
        this.tableLocator = page.locator('table');
        this.buttonPlusRowLocator = page.getByTestId('g-md-yfm-table-plus-row');
        this.buttonPlusColumnLocator = page.getByTestId('g-md-yfm-table-plus-column');
        this.insertCursor = page.getByTestId('g-md-yfm-table-insert-cursor');
        this.dropCursor = page.locator('.prosemirror-dropcursor-block');
        this.dragPreview = page.locator('.g-md-yfm-table-dnd-ghost');

        this.rowButtonLocator = page.getByTestId('g-md-yfm-table-row-btn');
        this.columnButtonLocator = page.getByTestId('g-md-yfm-table-column-btn');
        this.cellMenus = {
            row: page.getByTestId('g-md-yfm-table-row-menu'),
            column: page.getByTestId('g-md-yfm-table-column-menu'),
        };
        this.cellMenuActions = {
            'add-column-after': page.getByTestId('g-md-yfm-table-action-add-column-after'),
            'add-column-before': page.getByTestId('g-md-yfm-table-action-add-column-before'),
            'add-row-after': page.getByTestId('g-md-yfm-table-action-add-row-after'),
            'add-row-before': page.getByTestId('g-md-yfm-table-action-add-row-before'),
            'remove-column': page.getByTestId('g-md-yfm-table-action-remove-column'),
            'remove-row': page.getByTestId('g-md-yfm-table-action-remove-row'),
            'duplicate-row': page.getByTestId('g-md-yfm-table-action-duplicate-row'),
            'duplicate-column': page.getByTestId('g-md-yfm-table-action-duplicate-column'),
            'remove-table': page.getByTestId('g-md-yfm-table-action-remove-table'),
            'header-toggle': page.getByTestId('g-md-yfm-table-row-header-toggle'),
            'cell-bg-open': page.getByTestId('g-md-yfm-table-action-cell-bg'),
            'cell-valign': page.getByTestId('g-md-yfm-table-action-cell-valign'),
            'cell-halign': page.getByTestId('g-md-yfm-table-action-cell-halign'),
        };
        this.alignmentMenus = {
            valign: page.getByTestId('g-md-yfm-table-valign-menu'),
            halign: page.getByTestId('g-md-yfm-table-halign-menu'),
        };
        this.cellBgPaletteLocator = page.getByRole('dialog', {
            name: 'Background color',
            exact: true,
        });
    }

    getMenuLocator(type: YfmTableCellMenuType) {
        return this.cellMenus[type];
    }

    getCellActionLocator(menuType: YfmTableCellMenuType, kind: YfmTableActionKind) {
        return this.cellMenus[menuType].locator(this.cellMenuActions[kind]);
    }

    getAlignmentItems(axis: 'halign' | 'valign', checked?: boolean) {
        return this.alignmentMenus[axis].getByRole('menuitemradio', {checked});
    }

    async openAlignmentMenu(type: YfmTableCellMenuType, axis: 'halign' | 'valign') {
        await this.getCellActionLocator(type, `cell-${axis}`).hover({scroll: 'none'});
        await this.expect(this.alignmentMenus[axis]).toBeVisible();
    }

    async openAlignmentMenuWithKeyboard(type: YfmTableCellMenuType, axis: 'halign' | 'valign') {
        const trigger = this.getCellActionLocator(type, `cell-${axis}`);
        await trigger.press('Enter');
        await this.expect(this.getAlignmentItems(axis).first()).toBeFocused();
        return trigger;
    }

    async openFirstMenu(type: YfmTableCellMenuType, table: Locator) {
        await this.focusFirstCell(table);
        await (await this.getCells(table)).first().hover();
        const button = type === 'row' ? this.rowButtonLocator : this.columnButtonLocator;
        await button.first().click();
        await this.expect(this.cellMenus[type]).toBeVisible();
    }

    getColumnInsertGroup() {
        return this.cellMenus.column.getByRole('group').filter({
            has: this.cellMenuActions['add-column-before'],
        });
    }

    getRect(locator: Locator) {
        return locator.evaluate((element) => {
            const {left, right, width} = element.getBoundingClientRect();
            return {left, right, width, centerX: (left + right) / 2};
        });
    }

    async startColumnDrag(source: Locator, target: Locator, offsetX?: number) {
        await source.click();
        await source.hover();
        const handle = this.columnButtonLocator.first();
        await handle.hover();
        const start = await handle.boundingBox();
        const end = await target.boundingBox();
        if (!start || !end) throw new Error('Column handle and target must be visible');

        const {mouse} = source.page();
        await mouse.down();
        await mouse.move(start.x + start.width / 2 + 5, start.y + start.height / 2);
        await mouse.move(end.x + (offsetX ?? end.width / 2), end.y + end.height / 2);
        await this.expect(this.dragPreview).toBeVisible();
    }

    async expectColumnDropAt(cell: Locator, edge: 'left' | 'right') {
        const x = (await this.getRect(cell))[edge];
        await this.expect(this.dropCursor).toBeVisible();
        await this.expect
            .poll(async () => (await this.getRect(this.dropCursor)).centerX)
            .toBeCloseTo(x, 0);
    }

    async dropColumn() {
        await this.dragPreview.page().mouse.up();
        await this.expect(this.dragPreview).toBeHidden();
        await this.expect(this.dropCursor).toBeHidden();
    }

    async getTable(locator?: Locator) {
        return locator?.locator(this.tableLocator) ?? this.tableLocator;
    }

    async getRows(table?: Locator) {
        return (table || (await this.getTable())).first().locator('> tbody > tr');
    }

    async getCells(table?: Locator) {
        return (table || (await this.getTable()))
            .first()
            .locator('> tbody > tr > th, > tbody > tr > td');
    }

    getSelectedCells(table: Locator) {
        return table.locator('.g-md-yfm-table-selected-cell');
    }

    async getRowButtons(_table?: Locator) {
        return this.rowButtonLocator;
    }

    async getColumnButtons(_table?: Locator) {
        return this.columnButtonLocator;
    }

    async doCellAction(menuType: YfmTableCellMenuType, kind: YfmTableActionKind) {
        const menu = this.cellMenus[menuType];
        await menu.waitFor({state: 'visible'});
        await menu.locator(this.cellMenuActions[kind]).click();
        await menu.waitFor({state: 'hidden'});
    }

    async clickPlusRow(_locator?: Locator) {
        await this.buttonPlusRowLocator.last().waitFor({state: 'visible'});
        await this.buttonPlusRowLocator.last().click();
    }

    async clickPlusColumn(_locator?: Locator) {
        await this.buttonPlusColumnLocator.last().waitFor({state: 'visible'});
        await this.buttonPlusColumnLocator.last().click();
    }

    async focusFirstCell(tableLocator?: Locator) {
        const cells = await this.getCells(tableLocator);
        const firstCell = cells.first();
        await firstCell.waitFor({state: 'visible'});
        await firstCell.click();
    }

    async focusCellByText(text: string, tableLocator?: Locator) {
        const cells = await this.getCells(tableLocator);
        const cellText = cells.getByText(text, {exact: true});
        await cellText.click();
        await this.expect
            .poll(() =>
                cellText.evaluate((element) => {
                    const editor:
                        | (typeof window.mdEditor & {_wysiwygView?: EditorView})
                        | undefined = window.mdEditor;
                    const view = editor?._wysiwygView;
                    return Boolean(
                        view && element.contains(view.domAtPos(view.state.selection.head).node),
                    );
                }),
            )
            .toBe(true);
    }

    getParagraphAfterTable(contenteditable: Locator) {
        return contenteditable.locator(':scope > table + p');
    }

    getCellBgSwatchLocator(label: string) {
        return this.cellBgPaletteLocator.getByLabel(label, {exact: true});
    }

    getCellBgSwatches() {
        return this.cellBgPaletteLocator.getByRole('button');
    }

    async openCellBgPaletteWithKeyboard(menuType: YfmTableCellMenuType) {
        const trigger = this.getCellActionLocator(menuType, 'cell-bg-open');
        await trigger.press('Enter');
        await this.expect(this.getCellBgSwatchLocator('No color')).toBeFocused();
        return trigger;
    }

    async openCellBgPalette(menuType: YfmTableCellMenuType) {
        const menu = this.cellMenus[menuType];
        await menu.waitFor({state: 'visible'});
        await this.getCellActionLocator(menuType, 'cell-bg-open').hover({scroll: 'none'});
        await this.cellBgPaletteLocator.waitFor({state: 'visible'});
    }

    async selectCellBg(menuType: YfmTableCellMenuType, swatchLabel: string) {
        await this.openCellBgPalette(menuType);
        await this.getCellBgSwatchLocator(swatchLabel).click({scroll: 'none'});
    }

    async closeMenu(menuType: YfmTableCellMenuType) {
        const button =
            menuType === 'row' ? this.rowButtonLocator.first() : this.columnButtonLocator.first();
        await button.click();
        await this.cellMenus[menuType].waitFor({state: 'hidden'});
    }
}

class SearchPanel {
    readonly panelLocator;

    readonly closeButtonLocator;
    readonly expandButtonLocator;

    readonly counterLocator;
    readonly nextButtonLocator;
    readonly prevButtonLocator;

    readonly searchInputLocator;
    readonly replaceInputLocator;

    readonly caseSensitiveCheckboxLocator;
    readonly wholeWordCheckboxLocator;

    readonly replaceButtonLocator;
    readonly replaceAllButtonLocator;

    constructor(page: Page) {
        this.panelLocator = page.getByTestId(SearchQA.Panel);

        this.closeButtonLocator = this.panelLocator.getByTestId(SearchQA.CloseBtn);
        this.expandButtonLocator = this.panelLocator.getByTestId(SearchQA.ExpandBtn);

        this.counterLocator = this.panelLocator.getByTestId(SearchQA.Counter);
        this.nextButtonLocator = this.panelLocator.getByTestId(SearchQA.NextBtn);
        this.prevButtonLocator = this.panelLocator.getByTestId(SearchQA.PrevBtn);

        this.searchInputLocator = this.panelLocator.getByTestId(SearchQA.FindInput);
        this.replaceInputLocator = this.panelLocator.getByTestId(SearchQA.ReplaceInput);

        this.caseSensitiveCheckboxLocator = this.panelLocator.getByTestId(
            SearchQA.CaseSensitiveCheck,
        );
        this.wholeWordCheckboxLocator = this.panelLocator.getByTestId(SearchQA.WholeWordCheck);

        this.replaceButtonLocator = this.panelLocator.getByTestId(SearchQA.ReplaceBtn);
        this.replaceAllButtonLocator = this.panelLocator.getByTestId(SearchQA.ReplaceAllBtn);
    }

    waitForVisible() {
        return this.panelLocator.waitFor({state: 'visible'});
    }

    waitForHidden() {
        return this.panelLocator.waitFor({state: 'hidden'});
    }

    close() {
        return this.closeButtonLocator.click();
    }

    expand() {
        return this.expandButtonLocator.click();
    }

    getCounterText() {
        return this.counterLocator.textContent();
    }

    fillFindText(text: string) {
        return this.searchInputLocator.locator('input').fill(text);
    }

    fillReplaceText(text: string) {
        return this.replaceInputLocator.locator('input').fill(text);
    }

    replace() {
        return this.replaceButtonLocator.click();
    }

    replaceAll() {
        return this.replaceAllButtonLocator.click();
    }
}

class MarkdownEditorLocators {
    readonly component;
    readonly contenteditable;
    readonly editor;
    readonly previewButton;
    readonly previewContent;
    readonly settingsButton;
    readonly settingsContent;
    readonly settingsVersion;
    readonly toolbars: MarkdownEditorToolbarsLocators;
    readonly toolbarMoreActionButton;
    readonly cmAutocomplete;
    readonly tableCellMenuButton;

    constructor(page: Page) {
        // page
        this.component = page.getByTestId('demo-md-editor');
        this.editor = page.getByTestId('g-md-editor-mode');
        this.previewButton = page.getByTestId('g-md-markup-preview-button');
        this.previewContent = page.getByTestId('demo-md-preview');
        this.settingsButton = page.getByTestId('g-md-settings-button');
        this.settingsContent = page.getByTestId('g-md-settings-content');
        this.settingsVersion = this.settingsContent.locator('.g-md-settings-content__version');
        this.toolbars = {
            main: page.getByTestId('g-md-toolbar-main'),
            additional: page.getByTestId('g-md-toolbar-additional'),
            selection: page.getByTestId('g-md-toolbar-selection'),
            commandMenu: page.getByTestId('g-md-toolbar-command-menu'),
        };

        // editor
        this.contenteditable = this.editor.locator('[contenteditable=true]');
        this.toolbarMoreActionButton = this.editor.getByTestId('g-md-toolbar-more-action');

        this.cmAutocomplete = this.editor.locator('.cm-tooltip-autocomplete');
        this.tableCellMenuButton = page.locator('.table-cell-floating-button');
    }
}

type PasteData = Partial<Record<DataTransferType, string>>;

type VisibleState = 'attached' | 'detached' | 'visible' | 'hidden' | undefined;

const DEFAULT_DELAY = 100;

class NativeExtensions {
    readonly preview;
    readonly panel;
    private readonly page: Page;

    constructor(page: Page, content: Locator) {
        this.page = page;
        this.preview = page.getByTestId('demo-md-preview');
        this.panel = content.locator('aside');
    }

    button(name: string) {
        return this.page.getByRole('button', {name, exact: true});
    }

    async openModules() {
        await this.page.getByText('Edit modules or load a bundle').click();
    }
}

export class MarkdownEditorPage {
    readonly nativeExtensions;
    readonly locators;
    readonly yfmTable;
    readonly tableCellSelection;
    readonly colorify;
    readonly yfmNote;
    readonly image;
    readonly link;
    readonly searchPanel;
    readonly codeBlock;
    protected readonly page: Page;
    protected readonly expect: Expect;

    constructor(page: Page, expect: Expect) {
        this.page = page;
        this.expect = expect;

        this.locators = new MarkdownEditorLocators(page);
        this.nativeExtensions = new NativeExtensions(page, this.locators.contenteditable);
        this.yfmTable = new YfmTable(page, expect);
        this.tableCellSelection = new TableCellSelection(page, expect);
        this.colorify = new Colorify(page, expect, this.locators);
        this.yfmNote = new YfmNote(page);
        this.image = new Image(page);
        this.link = new Link(page, expect);
        this.searchPanel = new SearchPanel(page);
        this.codeBlock = new CodeBlock(page, this.locators.contenteditable);
    }

    /**
     * Checks that the current editor mode matches the expected one
     */
    async assertMode(mode: MarkdownEditorMode) {
        await this.expect.poll(() => this.getMode()).toBe(mode);
    }

    /**
     * Asserts that the main toolbar button with the given aria-label is disabled.
     */
    async assertMainToolbarButtonDisabled(label: string, subLabel?: string) {
        const button = this.locators.toolbars.main.getByLabel(label);

        if (subLabel) {
            await button.click();
            await this.page.waitForTimeout(DEFAULT_DELAY);

            const item = this.getToolbarMenuByLabel(label).getByLabel(subLabel);
            await this.expect(item).toHaveClass(/disabled/);
            await button.click();
        } else {
            await this.expect(button).toHaveClass(/disabled/);
        }
    }

    /**
     * Asserts that the additional toolbar button with the given aria-label is disabled.
     */
    async assertAdditionalToolbarButtonDisabled(label: string) {
        await this.openMainToolbarMoreMenu();

        const button = this.locators.toolbars.additional.getByLabel(label);
        await this.expect(button).toHaveClass(/disabled/);
    }

    /**
     * Asserts that the selection toolbar button with the given aria-label is disabled.
     */
    async assertSelectionToolbarButtonDisabled(label: string) {
        const button = this.locators.toolbars.selection.getByLabel(label);
        await this.expect(button).toHaveClass(/disabled/);
    }

    /**
     * Asserts that the main toolbar button with the given aria-label is enabled.
     */
    async assertMainToolbarButtonEnabled(label: string, subLabel?: string) {
        const button = this.locators.toolbars.main.getByLabel(label);

        if (subLabel) {
            await button.click();
            await this.page.waitForTimeout(DEFAULT_DELAY);

            const item = this.getToolbarMenuByLabel(label).getByLabel(subLabel);
            await this.expect(item).not.toHaveClass(/disabled/);
            await button.click();
        } else {
            await this.expect(button).not.toHaveClass(/disabled/);
        }
    }

    /**
     * Asserts that the additional toolbar button with the given aria-label is enabled.
     */
    async assertAdditionalToolbarButtonEnabled(label: string) {
        await this.openMainToolbarMoreMenu();

        const button = this.locators.toolbars.additional.getByLabel(label);
        await this.expect(button).not.toHaveClass(/disabled/);
    }

    /**
     * Asserts that the selection toolbar button with the given aria-label is enabled.
     */
    async assertSelectionToolbarButtonEnabled(label: string) {
        const button = this.locators.toolbars.selection.getByLabel(label);
        await this.expect(button).not.toHaveClass(/disabled/);
    }

    /**
     * Asserts that the main toolbar button with the given aria-label is selected.
     */
    async assertMainToolbarButtonSelected(label: string) {
        const button = this.locators.toolbars.main.getByLabel(label);
        await this.expect(button).toHaveClass(/selected/);
    }

    /**
     * Asserts that the selection toolbar button with the given aria-label is selected.
     * If the button is "Heading", checks that the heading is selected as specified.
     */
    async assertSelectionToolbarButtonSelected(label: string, selectedLabel?: string) {
        if (label === 'Heading') {
            const select = this.locators.toolbars.selection.getByTestId('g-md-toolbar-text-select');
            const text = await select.locator('span').innerText();

            await this.expect(text).toBe(selectedLabel);
        } else {
            const button = this.locators.toolbars.selection.getByLabel(label);
            await this.expect(button).toHaveClass(/selected/);
        }
    }

    /**
     * Asserts that the main toolbar button with the given aria-label is not selected.
     */
    async assertMainToolbarButtonNotSelected(label: string) {
        const button = this.locators.toolbars.main.getByLabel(label);
        await this.expect(button).not.toHaveClass(/selected/);
    }

    /**
     * Asserts that the selection toolbar button with the given aria-label is not selected.
     */
    async assertSelectionToolbarButtonNotSelected(label: string) {
        const button = this.locators.toolbars.selection.getByLabel(label);
        await this.expect(button).not.toHaveClass(/selected/);
    }

    /**
     * Returns the current editor mode
     */
    async getMode(): Promise<MarkdownEditorMode> {
        const value = await this.locators.editor.getAttribute('data-mode');
        const mode = value as MarkdownEditorMode | null;
        if (mode === 'wysiwyg' || mode === 'markup') return mode;
        throw new Error(`MarkdownEditorPage.getMode(): unknown editor mode "${mode}"`);
    }

    getWysiwygState() {
        return this.page.evaluate(() => {
            // @ts-expect-error Internal view is available in the demo.
            const state = window.mdEditor._wysiwygView.state;
            return {
                doc: state.doc.toJSON(),
                selection: state.selection.toJSON(),
                parentOffset: state.selection.$head.parentOffset,
                selectedNode: state.doc.nodeAt(state.selection.from)?.toJSON(),
            };
        });
    }

    /**
     * Opens the command menu toolbar and optionally searches for a command.
     */
    async openCommandMenuToolbar(search = '') {
        await this.pressSequentially('/' + search);
        await this.locators.toolbars.commandMenu.waitFor({state: 'visible'});
    }

    /**
     * Finds an element in the command menu by its text
     */
    getByTextInCommandMenu(text: string): Locator {
        return this.locators.toolbars.commandMenu.getByText(text);
    }

    /**
     * Selects a command from the command menu by first searching and then clicking the command.
     */
    async selectFromCommandMenu(searchText: string, commandText: string) {
        await this.openCommandMenuToolbar(searchText);
        await this.getByTextInCommandMenu(commandText).click();
        await this.locators.toolbars.commandMenu.waitFor({state: 'detached'});
    }

    /**
     * Finds an element by selector within the contenteditable area
     */
    getBySelectorInContenteditable(selector: string | Locator): Locator {
        return this.locators.contenteditable.locator(selector);
    }

    /**
     * Finds an element by text within the contenteditable area
     */
    getByTextInContenteditable(text: string): Locator {
        return this.locators.contenteditable.getByText(text);
    }

    /**
     * Returns a locator for the toolbar button by its aria-label
     */
    getToolbarButton(label: string): Locator {
        return this.page.getByLabel(label);
    }

    /**
     * Returns the current visibility state of the preview
     */
    async getPreview(): Promise<VisibleState> {
        const previewContent = await this.locators.previewContent;
        if (await previewContent.isVisible()) {
            return 'visible';
        }

        const previewButton = await this.locators.previewButton;
        if (await previewButton.isVisible()) {
            return 'hidden';
        }
        return undefined;
    }

    /**
     * Switches the editor to the specified mode
     */
    async switchMode(mode: MarkdownEditorMode) {
        if ((await this.getMode()) === mode) return;

        await this.page.evaluate((nextMode) => {
            if (!window.mdEditor) {
                throw new Error(
                    'window.mdEditor is undefined: the mounted component must call useEditorHandle()',
                );
            }

            // the settings menu hides the preview along with the mode change
            window.mdEditor.setEditorMode(nextMode);
            window.mdEditor.changePreviewVisible(false);
        }, mode);
        await this.assertMode(mode);
    }

    /**
     * Toggles or sets the preview visibility state
     */
    async switchPreview(state?: VisibleState) {
        const currentState = await this.getPreview();
        const revertState = currentState === 'visible' ? 'hidden' : 'visible';
        const targetState = state === undefined ? revertState : state;

        if (currentState === targetState) {
            return;
        }

        await this.switchMode('markup');
        await this.locators.previewButton.click();

        await this.locators.previewContent.waitFor({
            state: targetState,
        });
    }

    /**
     * Opens the settings popup if it is not already open
     */
    async openSettingsPopup() {
        if (await this.locators.settingsContent.isVisible()) return;

        await this.locators.settingsButton.click();
        await this.locators.settingsContent.waitFor({state: 'visible'});
    }

    /**
     * Clicks the "more actions" button on the toolbar
     */
    async clickMainToolbarMoreActionButton() {
        await this.locators.toolbarMoreActionButton.click();
    }

    /**
     * Opens the "more actions" menu in the main toolbar if it is not already open.
     */
    async openMainToolbarMoreMenu() {
        const visible = await this.locators.toolbars.additional.isVisible();
        if (!visible) {
            await this.clickMainToolbarMoreActionButton();
            await this.locators.toolbars.additional.waitFor({state: 'visible'});
        }
    }

    /**
     * Hides the "more actions" menu in the main toolbar if it is visible.
     */
    async hideToolbarMoreMenu() {
        const visible = await this.locators.toolbars.additional.isVisible();
        if (visible) {
            await this.clickMainToolbarMoreActionButton();
            await this.locators.toolbars.additional.waitFor({state: 'hidden'});
        }
    }

    /**
     * Returns the locator for the toolbar dropdown menu related to the given label.
     */
    getToolbarMenuByLabel(label: string): Locator {
        return this.page.locator(`[data-toolbar-menu-for="${label}"]`);
    }

    /**
     * Clicks a main toolbar button using its aria-label.
     */
    async clickMainToolbarButton(label: string, subLabel?: string) {
        const button = this.locators.toolbars.main.getByLabel(label);

        await this.expect(button).toBeEnabled();
        await button.click();

        if (subLabel) {
            await this.page.waitForTimeout(DEFAULT_DELAY);

            const item = this.getToolbarMenuByLabel(label).getByLabel(subLabel);

            await this.expect(item).toBeEnabled();
            await item.click();
        }
    }

    /**
     * Clicks a additional toolbar button using its aria-label.
     */
    async clickAdditionalToolbarButton(label: string) {
        await this.openMainToolbarMoreMenu();

        const button = this.locators.toolbars.additional.getByLabel(label);

        await this.expect(button).toBeEnabled();
        await button.click();
    }

    /**
     * Clicks a selection toolbar button using its aria-label.
     */
    async clickSelectionToolbarButton(label: string, subLabel?: string) {
        const button =
            label === 'Heading'
                ? this.locators.toolbars.selection.getByTestId('g-md-toolbar-text-select')
                : this.locators.toolbars.selection.getByLabel(label);

        await this.expect(button).toBeEnabled();
        await button.click();

        if (subLabel) {
            await this.page.waitForTimeout(DEFAULT_DELAY);

            const item =
                label === 'Heading'
                    ? this.locators.toolbars.selection.getByLabel(subLabel)
                    : this.getToolbarMenuByLabel(label).getByLabel(subLabel);

            await this.expect(item).toBeEnabled();
            await item.click();
        }
    }

    /**
     * Clears all content from the contenteditable area
     */
    async clearContent() {
        await this.fill('');
    }

    /**
     * Removes focus from the contenteditable area
     */
    async blur() {
        await this.locators.contenteditable.blur();
    }

    /**
     * Add focus from the contenteditable area
     */
    async focus() {
        await this.locators.contenteditable.focus();
    }

    async focusText(text: string) {
        const content = this.locators.contenteditable;
        const target =
            (await this.getMode()) === 'markup'
                ? content.locator('.cm-line').filter({hasText: text})
                : content.getByText(text, {exact: true});
        await target.click();
        await this.press('Home');
        await this.expect
            .poll(() =>
                target.evaluate((element) => {
                    const selection = window.getSelection();
                    const editor:
                        | (typeof window.mdEditor & {_wysiwygView?: EditorView})
                        | undefined = window.mdEditor;
                    const view = editor?._wysiwygView;
                    return Boolean(
                        selection?.isCollapsed &&
                        element.contains(selection.anchorNode) &&
                        (editor?.currentMode === 'markup' ||
                            (view &&
                                element.contains(view.domAtPos(view.state.selection.head).node))),
                    );
                }),
            )
            .toBe(true);
    }

    async assertTabFocusNavigation(text: string, before: Locator, after: Locator) {
        const original = await this.getValue();
        const content = this.locators.contenteditable;
        await this.focusText(text);
        await this.expect(content).toBeFocused();
        await this.page.keyboard.press('Tab');

        await this.expect(after).toBeFocused();
        this.expect(await this.getValue()).toBe(original);

        await this.focusText(text);
        await this.expect(content).toBeFocused();
        await this.page.keyboard.press('Shift+Tab');

        await this.expect(before).toBeFocused();
        this.expect(await this.getValue()).toBe(original);
    }

    async getValue() {
        return this.page.evaluate(() => {
            if (!window.mdEditor) throw new Error('Editor handle is missing');
            return window.mdEditor.getValue();
        });
    }

    async setTabFocusMode(mode: TabFocusMode) {
        await this.page.evaluate((nextMode) => {
            if (!window.mdEditor) throw new Error('Editor handle is missing');
            window.mdEditor.setTabFocusMode(nextMode);
        }, mode);
    }

    async waitForTextCursorAtEnd() {
        await this.expect
            .poll(() =>
                this.page.evaluate(() => {
                    // @ts-expect-error Internal view is available in the demo.
                    const state = window.mdEditor?._wysiwygView?.state;
                    return (
                        state?.selection.empty && state.selection.to === state.doc.content.size - 1
                    );
                }),
            )
            .toBe(true);
    }

    /**
     * Presses a key within the contenteditable area
     */
    async press(key: string, times = 1) {
        while (times > 0) {
            await this.locators.contenteditable.press(key);
            times--;
        }
    }

    /**
     * Presses each character sequentially in the contenteditable area
     */
    async pressSequentially(key: string) {
        await this.locators.contenteditable.pressSequentially(key);
    }

    /**
     * Types the given sequence of characters and then presses Space to apply an input rule.
     */
    async inputRule(sequence: string) {
        await this.pressSequentially(sequence);
        await this.press('Space');
    }

    /**
     * Pastes data into the contenteditable area
     */
    async paste(value: PasteData | string) {
        const data: PasteData = typeof value === 'string' ? {'text/plain': value} : value;

        await this.locators.contenteditable.evaluate((element, data) => {
            const clipboardData = new DataTransfer();

            for (const [key, value] of Object.entries(data)) {
                if (value !== undefined) clipboardData.setData(key, value);
            }

            element.focus();
            element.dispatchEvent(new ClipboardEvent('paste', {clipboardData}));
        }, data);
    }

    async dispatchClipboardEvent(type: 'copy' | 'cut'): Promise<PasteData> {
        return this.locators.contenteditable.evaluate((element, eventType) => {
            const clipboardData = new DataTransfer();
            element.dispatchEvent(
                new ClipboardEvent(eventType, {bubbles: true, cancelable: true, clipboardData}),
            );

            return Object.fromEntries(
                Array.from(clipboardData.types, (dataType) => [
                    dataType,
                    clipboardData.getData(dataType),
                ]),
            ) as PasteData;
        }, type);
    }

    /**
     * Fills the contenteditable area with the provided text
     */
    async fill(text: string) {
        const mode = await this.getMode();

        if (mode === 'wysiwyg') {
            await this.switchMode('markup');
        }
        await this.locators.contenteditable.fill(text);
        await this.page.waitForTimeout(DEFAULT_DELAY);

        await this.switchMode(mode);
        await this.page.waitForTimeout(DEFAULT_DELAY);
    }

    /**
     * Selects text within the contenteditable area
     */
    async selectTextIn(selector?: string) {
        let loc = this.locators.contenteditable;
        if (selector) loc = loc.locator(selector);

        await loc.selectText();
        await this.page.waitForTimeout(DEFAULT_DELAY);
    }

    /**
     * Waits for the CodeMirror autocomplete popup to become visible.
     */
    async waitForCMAutocomplete() {
        await this.locators.cmAutocomplete.waitFor({state: 'visible'});
    }

    /**
     * Waits for the CodeMirror autocomplete popup to become hidden.
     */
    async waitForCMAutocompleteHidden() {
        await this.locators.cmAutocomplete.waitFor({state: 'hidden'});
    }

    async openSearchPanel() {
        await this.focus();
        await this.locators.contenteditable.press('Meta+F');
        await this.searchPanel.waitForVisible();
    }
}

class TableCellSelection {
    readonly editor: Locator;
    readonly tableWithoutControls: Locator;
    readonly selectionButton: Locator;
    readonly markdownCellButton: Locator;
    readonly selectionMenu: Locator;
    readonly scrollContainer: Locator;
    private readonly page: Page;
    private readonly expect: Expect;

    constructor(page: Page, expect: Expect) {
        this.page = page;
        this.expect = expect;
        this.editor = page.getByTestId('demo-md-editor');
        this.tableWithoutControls = page.locator('.ProseMirror table:not(:has(> thead))').first();
        this.selectionButton = page.getByTestId('g-md-yfm-table-cell-selection-btn');
        this.markdownCellButton = page.locator('.table-cell-floating-button');
        this.selectionMenu = page.getByTestId('g-md-yfm-table-cell-selection-menu');
        this.scrollContainer = page.getByTestId('table-cell-selection-scroll');
    }

    getTable(kind: 'markdown' | 'yfm', index = 0) {
        return this.page
            .locator(
                kind === 'markdown'
                    ? '.ProseMirror table:has(> thead)'
                    : '.ProseMirror .g-md-yfm-table-view',
            )
            .nth(index);
    }

    getCells(table: Locator) {
        return table.locator(':scope > thead > tr > th, :scope > tbody > tr > td');
    }

    getNestedTable(table: Locator) {
        return table.locator('table');
    }

    getInlineCode(cell: Locator) {
        return cell.locator('code');
    }

    getSelectedCells(table: Locator) {
        return table.locator('.g-md-table-selected-cell');
    }

    getBodyCells(table: Locator) {
        return table.locator(':scope > tbody > tr > td');
    }

    async selectCells(from: Locator, to: Locator) {
        await from.click();
        await to.click({modifiers: ['Shift']});
    }

    async selectCell(cell: Locator) {
        await cell.click({clickCount: 3});
        await this.expect(cell).toHaveClass(/g-md-table-selected-cell/);
    }

    async clickCell(cell: Locator) {
        await cell.click();
        await this.expect
            .poll(() =>
                cell.evaluate((element) => {
                    // @ts-expect-error Internal view is available in the demo.
                    const view = window.mdEditor?._wysiwygView;
                    if (!view) return false;
                    const selection = view.state.selection;
                    return (
                        selection.toJSON().type === 'text' &&
                        selection.from >= view.posAtDOM(element, 0) &&
                        selection.to <= view.posAtDOM(element, element.childNodes.length)
                    );
                }),
            )
            .toBe(true);
    }

    async composeText(text: string, finish: 'commit' | 'cancel' = 'commit') {
        const client = await this.page.context().newCDPSession(this.page);
        await client.send('Input.imeSetComposition', {
            text,
            selectionStart: text.length,
            selectionEnd: text.length,
        });
        if (finish === 'cancel') {
            await client.send('Input.imeSetComposition', {
                text: '',
                selectionStart: 0,
                selectionEnd: 0,
            });
        } else {
            await client.send('Input.insertText', {text});
        }
        await client.detach();
    }

    async waitForSelectedText(text: string) {
        await this.expect
            .poll(() =>
                this.page.evaluate(() => {
                    // @ts-expect-error Internal view is available in the demo.
                    const state = window.mdEditor?._wysiwygView?.state;
                    return state?.doc.textBetween(state.selection.from, state.selection.to);
                }),
            )
            .toBe(text);
    }

    async drag(from: Locator, to: Locator) {
        await this.startDrag(from, to);
        await this.page.mouse.up();
    }

    async startDrag(from: Locator, to: Locator) {
        await from.scrollIntoViewIfNeeded();
        const first = await from.boundingBox();
        const last = await to.boundingBox();
        if (!first || !last) throw new Error('Table cells must be visible');
        await this.page.mouse.move(first.x + first.width / 2, first.y + first.height / 2);
        await this.page.mouse.down();
        await this.page.mouse.move(last.x + last.width / 2, last.y + last.height / 2, {steps: 6});
    }

    getSelectionAction(action: string) {
        return this.selectionMenu.getByTestId(`g-md-yfm-table-action-${action}`);
    }

    getSelectionMenuItems() {
        return this.selectionMenu.getByRole('menuitem');
    }

    getBackgroundSwatch(name: string) {
        return this.page.getByRole('button', {name, exact: true});
    }

    getSelectedBackgroundSwatches() {
        return this.page.locator('.g-md-yfm-table-cell-bg-palette button[aria-pressed="true"]');
    }

    async openSelectionMenu() {
        await this.selectionButton.click();
        await this.expect(this.selectionMenu).toBeVisible();
    }

    async openSelectionPalette() {
        await this.openSelectionMenu();
        // Scrolling closes the menu, even when Playwright scrolls during an animation retry.
        await this.getSelectionAction('cell-bg').click({scroll: 'none'});
        await this.expect(this.getBackgroundSwatch('No color')).toBeVisible();
    }

    async clearSelectedCells() {
        await this.getSelectionAction('clear-cells').click({scroll: 'none'});
    }

    async scrollBy(top: number) {
        await this.scrollContainer.evaluate((element, amount) => element.scrollBy(0, amount), top);
    }

    async scrollTableBy(table: Locator, left: number) {
        await table.evaluate((element, amount) => element.scrollBy(amount, 0), left);
    }

    getSelectedStyles(cell: Locator) {
        return cell.evaluate((element) => {
            const normal = getComputedStyle(element);
            const after = getComputedStyle(element, '::after');
            return {
                position: normal.position,
                overflow: normal.overflow,
                borderColor: normal.borderColor,
                top: after.top,
                bottom: after.bottom,
                left: after.left,
                right: after.right,
                border: after.border,
                borderRadius: after.borderRadius,
                zIndex: after.zIndex,
                pointerEvents: after.pointerEvents,
            };
        });
    }

    getCellText(cell: Locator) {
        return cell.evaluate((element) => {
            const content = element.cloneNode(true) as Element;
            content
                .querySelectorAll('.g-md-placeholder')
                .forEach((placeholder) => placeholder.remove());
            return content.textContent;
        });
    }

    async getTextRect(cell: Locator) {
        await cell.scrollIntoViewIfNeeded();
        return cell.evaluate((element) => {
            const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
            const text = walker.nextNode();
            if (!text) throw new Error('Cell text is missing');
            const range = document.createRange();
            range.selectNodeContents(text);
            return range.getBoundingClientRect().toJSON() as {
                left: number;
                right: number;
                top: number;
                bottom: number;
            };
        });
    }
}
