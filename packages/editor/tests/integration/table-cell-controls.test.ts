import {createElement, isValidElement} from 'react';

import {ThemeProvider} from '@gravity-ui/uikit';
import {redo, undo, undoDepth} from 'prosemirror-history';
import type {Node} from 'prosemirror-model';
import {Plugin, TextSelection} from 'prosemirror-state';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {afterEach, describe, expect, it, onTestFinished, vi} from 'vitest';

import {type Extension, WysiwygEditor, type WysiwygEditorOptions, getLoggerFromState} from '#core';
import {ReactRenderStorage, ReactRendererComponent} from 'src/common/react-renderer';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {History} from 'src/wysiwyg/extensions/behavior/History';
import {ReactRendererExtension} from 'src/wysiwyg/extensions/behavior/ReactRenderer';
import {TableCellSelectionExtension} from 'src/wysiwyg/extensions/behavior/TableCellSelection/TableCellSelectionExtension';
import {YfmTable} from 'src/wysiwyg/extensions/yfm/YfmTable';
import {insertEmptyColumn} from 'src/wysiwyg/extensions/yfm/YfmTable/plugins/YfmTableControls/commands/insert-empty-column';
import {insertEmptyRow} from 'src/wysiwyg/extensions/yfm/YfmTable/plugins/YfmTableControls/commands/insert-empty-row';
import {
    CellSelectionControl,
    type CellSelectionControlProps,
} from 'src/wysiwyg/extensions/yfm/YfmTable/plugins/YfmTableControls/components/CellSelectionControl/CellSelectionControl';
import {focusPluginKey} from 'src/wysiwyg/extensions/yfm/YfmTable/plugins/YfmTableControls/plugins/focus-plugin-key';
import {getTableGeometry} from 'src/wysiwyg/utils/table/cell-selection/geometry';
import {TableCellSelection} from 'src/wysiwyg/utils/table/cell-selection/selection';

const editors: WysiwygEditor[] = [];
afterEach(() => {
    editors.splice(0).forEach((editor) => editor.destroy());
});

describe('table cell controls integration', () => {
    it.each([
        {type: 'row', cellIndex: 2, insert: insertEmptyColumn({tablePos: 0, colIndex: 0})},
        {type: 'column', cellIndex: 1, insert: insertEmptyRow({tablePos: 0, rowIndex: 0})},
    ] as const)(
        'should clear the $type highlight when the menu cell moves inside the table',
        async ({type, cellIndex, insert}) => {
            const view = await openMenu(type, 'bg', '#|\n|| A | B ||\n|| C | D ||\n|#', cellIndex);
            const palette = required(document.querySelector('.g-md-yfm-table-cell-bg-palette'));
            const highlight = '.g-md-yfm-table-selected-cell';
            expect(view.dom.querySelectorAll(highlight)).toHaveLength(2);

            await act(async () => {
                insert(view.state, view.dispatch);
            });
            expect(palette.isConnected).toBe(false);
            expect(view.dom.querySelector(highlight)).toBeNull();
        },
    );

    it('should update the open palette across merged columns', async () => {
        const view = await openMenu(
            'column',
            'bg',
            '#|\n|| A | > | B ||\n|| C |::{bg="red"} D |::{bg="blue"} E ||\n|#',
        );
        const palette = required(document.querySelector('.g-md-yfm-table-cell-bg-palette'));
        expect(palette.querySelector('[aria-pressed="true"]')).toBeNull();

        const cell = required(tableGeometry(view.state.doc).cellAt(1, 1));
        await act(async () =>
            view.dispatch(view.state.tr.setNodeAttribute(cell.offset, 'data-bg', null)),
        );
        expect(palette.querySelector('[aria-pressed="true"]')?.getAttribute('aria-label')).toBe(
            'No color',
        );

        const first = required(tableGeometry(view.state.doc).cellAt(0, 0));
        await act(async () =>
            view.dispatch(
                view.state.tr.setNodeMarkup(first.offset, undefined, {
                    ...first.node.attrs,
                    'data-bg': 'red',
                }),
            ),
        );
        expect(palette.isConnected).toBe(true);
        expect(palette.querySelector('[aria-pressed="true"]')).toBeNull();
    });

    it('should update the open row alignment when another cell changes', async () => {
        const view = await openMenu('row', 'valign', '#|\n|| A |::{valign="bottom"} B ||\n|#');
        const menu = required(document.querySelector('[data-qa="g-md-yfm-table-valign-menu"]'));
        expect(menu.querySelector('[aria-checked="true"]')).toBeNull();

        const cell = required(tableGeometry(view.state.doc).cellAt(0, 1));
        await act(async () =>
            view.dispatch(view.state.tr.setNodeAttribute(cell.offset, 'data-valign', null)),
        );
        expect(menu.querySelector('[aria-checked="true"]')?.textContent).toBe('Top');
    });

    it.each([true, false])('should render a cell background with controls=%s', (controls) => {
        const {editor} = createEditor({controls, initialContent: '#|\n||::{bg="red"} A ||\n|#'});
        expect(editor.dom.querySelector('td.cell-bg-red')?.textContent).toBe('A');
    });

    it.each([true, false])(
        'should preserve a multiword background as data with controls=%s',
        (controls) => {
            const {editor} = createEditor({
                controls,
                initialContent: '#|\n||::{bg="custom blue"} A ||\n|#',
            });
            const cell = required(editor.dom.querySelector('td'));
            expect(cell.getAttribute('data-bg')).toBe('custom blue');
            expect(Array.from(cell.classList)).not.toContainEqual(
                expect.stringMatching(/^cell-bg-/),
            );
            expect(cell.classList.contains('blue')).toBe(false);
            expect(editor.getValue()).toContain('::{bg="custom blue"}');
        },
    );

    it.each(['onMergeCellsClick', 'onSplitCellsClick'] as const)(
        'should apply retained %s to the latest cells and undo it separately from typing',
        (action) => {
            const context = createEditor({
                initialContent: '#|\n|| A | > | B ||\n|| C | > | D ||\n|#',
            });
            const {editor} = context;
            const {view} = editor;
            view.dispatch(view.state.tr.insertText('before'));
            selectCells(editor, 0, 1);
            const run = required(control(context)[action]);
            selectCells(editor, 3, 2);
            const before = view.state;
            run();
            const result = view.state;
            expect((result.selection as TableCellSelection).rect).toEqual({
                top: 1,
                left: 0,
                bottom: 2,
                right: 3,
            });

            view.dispatch(result.tr.insertText('after'));
            expect(undoDepth(view.state)).toBe(3);
            for (const [command, expected] of [
                [undo, result],
                [undo, before],
                [redo, result],
            ] as const) {
                command(view.state, view.dispatch);
                expect(view.state.doc.eq(expected.doc)).toBe(true);
                // FIXME: prosemirror-history 1.5.2 places the cursor near the change on redo.
                expect(view.state.selection.eq(expected.selection)).toBe(command === undo);
            }
        },
    );

    it.each(['an ordinary cell', 'a text cursor'])(
        'should ignore retained merge and split for %s',
        (selection) => {
            const context = createEditor({initialContent: '#|\n|| A | > | B ||\n|#'});
            const {editor} = context;
            selectCells(editor, 0, 1);
            const {onMergeCellsClick, onSplitCellsClick} = control(context);
            if (selection === 'an ordinary cell') selectCells(editor, 1);
            else
                editor.view.dispatch(
                    editor.view.state.tr.setSelection(TextSelection.create(editor.doc, 5)),
                );
            const before = editor.view.state;
            required(onMergeCellsClick)();
            required(onSplitCellsClick)();
            expect(editor.view.state).toBe(before);
        },
    );

    it('should distinguish header and body defaults in a cell selection', () => {
        const context = createEditor({
            headerRows: true,
            initialContent: '#|\n|:{header-rows="1"}\n|| A | B ||\n|| C | D ||\n|#',
        });
        selectCells(context.editor, 0, 1);
        expect(control(context).getAlignment().valign).toBe('center');

        selectCells(context.editor, 0, 2);
        expect(control(context).getAlignment()).toEqual({halign: 'start'});
    });

    it('should report opening the cell menu and running its actions', async () => {
        const context = createEditor();
        selectCells(context.editor, 0);
        const event = vi.fn();
        getLoggerFromState(context.editor.view.state).on('event', event);
        const menu = control(context);
        await renderWithTheme(createElement(CellSelectionControl, menu));
        const button = required(
            document.querySelector<HTMLButtonElement>(
                '[data-qa="g-md-yfm-table-cell-selection-btn"]',
            ),
        );
        for (const expanded of ['true', 'false', 'true']) {
            await act(async () => button.click());
            expect(button.getAttribute('aria-expanded')).toBe(expanded);
        }
        menu.onCellBgChange(null);
        const insertRow = required(
            document.querySelector<HTMLElement>('[data-qa="g-md-yfm-table-action-add-row-after"]'),
        );
        await act(async () => insertRow.click());
        expect(button.getAttribute('aria-expanded')).toBe('false');
        const geometry = tableGeometry(context.editor.doc);
        expect(geometry.height).toBe(3);
        expect(geometry.cellAt(1, 0)?.node.textContent).toBe('');
        expect(geometry.cellAt(2, 0)?.node.textContent).toBe('C');
        menu.onClearCellsClick(); // The insertion moved the cursor out of the cell selection.
        expect(event.mock.calls.map(([data]) => data)).toMatchObject([
            {node: 'yfm-table', event: 'open-cell-selection-menu'},
            {node: 'yfm-table', event: 'open-cell-selection-menu'},
            {source: 'cell-selection-menu', event: 'selection-set-cell-bg', value: 'no-color'},
            {source: 'cell-selection-menu', event: 'row-insert-after'},
        ]);
    });

    it('should clear cells through the control and restore the selection on undo', () => {
        const context = createEditor();
        const {editor} = context;
        selectCells(editor, 0, 1);
        const before = editor.doc;
        const selection = editor.view.state.selection;

        control(context).onClearCellsClick();
        expect(editor.doc.textContent).toBe('CD');
        expect(editor.view.state.selection).toBeInstanceOf(TableCellSelection);
        expect(control(context).selection.rect).toEqual({top: 0, bottom: 1, left: 0, right: 2});
        expect(undoDepth(editor.view.state)).toBe(1);
        expect(undo(editor.view.state, editor.view.dispatch)).toBe(true);
        expect(editor.doc.eq(before)).toBe(true);
        expect(editor.view.state.selection.eq(selection)).toBe(true);
        editor.doc.check();
    });

    it('should keep two background changes in separate undo events', () => {
        const context = createEditor();
        const {editor} = context;
        selectCells(editor, 0, 1);
        control(context).onCellBgChange('red');
        const red = editor.doc;
        control(context).onCellBgChange('blue');
        expect(undoDepth(editor.view.state)).toBe(2);
        undo(editor.view.state, editor.view.dispatch);
        expect(editor.doc.eq(red)).toBe(true);
        control(context).onCellBgChange('red');
        expect(redo(editor.view.state, editor.view.dispatch)).toBe(true);
        expect(control(context).currentCellBg).toBe('blue');
    });

    it('should separate input on both sides and skip notifications for a no-op', () => {
        const onChange = vi.fn();
        const context = createEditor({onChange});
        const {editor} = context;
        editor.view.dispatch(editor.view.state.tr.insertText('before'));
        const before = editor.doc;
        selectCells(editor, 0);
        onChange.mockClear();
        control(context).onCellBgChange('red');
        expect(onChange).toHaveBeenCalledTimes(2);
        const colored = editor.doc;
        onChange.mockClear();
        control(context).onCellBgChange('red');
        expect(onChange).not.toHaveBeenCalled();
        const cell = required(tableGeometry(editor.doc).cellAt(0, 0));
        editor.view.dispatch(
            editor.view.state.tr
                .setSelection(TextSelection.create(editor.doc, cell.offset + 2))
                .insertText('after'),
        );
        expect(undoDepth(editor.view.state)).toBe(3);
        undo(editor.view.state, editor.view.dispatch);
        expect(editor.doc.eq(colored)).toBe(true);
        undo(editor.view.state, editor.view.dispatch);
        expect(editor.doc.eq(before)).toBe(true);
        redo(editor.view.state, editor.view.dispatch);
        expect(editor.doc.eq(colored)).toBe(true);
    });

    it('should keep appended normalization in the same undo event', () => {
        const context = createEditor({
            extra: (builder) =>
                builder.addPlugin(
                    () =>
                        new Plugin({
                            appendTransaction(transactions, _old, state) {
                                if (!transactions.some((tr) => tr.docChanged)) return null;
                                const cell = tableGeometry(state.doc).cellAt(0, 0);
                                if (
                                    !cell ||
                                    cell.node.attrs['data-bg'] !== 'red' ||
                                    cell.node.textContent.endsWith('!')
                                )
                                    return null;
                                return state.tr.insertText('!', cell.offset + 3);
                            },
                        }),
                ),
        });
        const {editor} = context;
        selectCells(editor, 0);
        const before = editor.doc;
        control(context).onCellBgChange('red');
        expect(editor.doc.textContent).toBe('A!BCD');
        expect(undoDepth(editor.view.state)).toBe(1);
        undo(editor.view.state, editor.view.dispatch);
        expect(editor.doc.eq(before)).toBe(true);
    });

    it.each([
        {action: 'onInsertRow', position: 'before', row: 1, col: 1},
        {action: 'onInsertRow', position: 'after', row: 2, col: 1},
        {action: 'onInsertColumn', position: 'before', row: 1, col: 1},
        {action: 'onInsertColumn', position: 'after', row: 1, col: 2},
    ] as const)(
        'should move the cursor after $action ($position) and restore selection on undo',
        ({action, position, row, col}) => {
            const context = createEditor();
            const {editor} = context;
            selectCells(editor, 3);
            const before = editor.doc;
            const selection = editor.view.state.selection;
            control(context)[action](position);
            const geometry = tableGeometry(editor.doc);
            expect(editor.view.state.selection).toBeInstanceOf(TextSelection);
            expect(editor.view.state.selection.from).toBe(
                required(geometry.cellAt(row, col)).offset + 2,
            );
            editor.doc.check();
            undo(editor.view.state, editor.view.dispatch);
            expect(editor.doc.eq(before)).toBe(true);
            expect(editor.view.state.selection.eq(selection)).toBe(true);
        },
    );

    it.each([
        {action: 'onRemoveRowsClick', text: 'AB', cursor: 'B'},
        {action: 'onRemoveColumnsClick', text: 'AC', cursor: 'C'},
    ] as const)(
        'should remove the selected strip through $action and restore selection on undo',
        ({action, text, cursor}) => {
            const context = createEditor();
            const {editor} = context;
            selectCells(editor, 3);
            const before = editor.doc;
            const selection = editor.view.state.selection;
            required(control(context)[action])();
            expect(editor.doc.textContent).toBe(text);
            expect(editor.view.state.selection.$from.parent.textContent).toBe(cursor);
            expect(editor.view.state.selection.$from.parentOffset).toBe(0);
            undo(editor.view.state, editor.view.dispatch);
            expect(editor.doc.eq(before)).toBe(true);
            expect(editor.view.state.selection.eq(selection)).toBe(true);
        },
    );

    it('should measure the selected corners after an edit moves the table', async () => {
        const context = createEditor();
        const {editor} = context;
        selectCells(editor, 0, 3);
        const props = control(context);
        const cells = props.tableElement.querySelectorAll('td');
        const measures = Array.from(cells, (cell) => vi.spyOn(cell, 'getBoundingClientRect'));
        const {schema, tr} = editor.view.state;
        editor.view.dispatch(
            tr.insert(0, schema.node('paragraph', null, schema.text('before the table'))),
        );

        await renderWithTheme(createElement(CellSelectionControl, props));
        expect(measures[3]).toHaveBeenCalled();
        expect(measures[0]).toHaveBeenCalled();
        expect(measures[1]).not.toHaveBeenCalled();
        expect(measures[2]).not.toHaveBeenCalled();
    });

    it('should reject a stale deletion handler after the selection changes shape', () => {
        const context = createEditor();
        selectCells(context.editor, 0);
        const removeRows = required(control(context).onRemoveRowsClick);
        selectCells(context.editor, 0, 3);
        const before = context.editor.doc;
        removeRows();
        expect(context.editor.doc).toBe(before);
    });

    it('should reject a retained handler after selection moves to another table', () => {
        const context = createEditor({initialContent: '#|\n|| A ||\n|#\n\n#|\n|| B ||\n|#'});
        selectCells(context.editor, 0);
        const clear = control(context).onClearCellsClick;
        selectCells(context.editor, 0, 0, context.editor.doc.child(0).nodeSize);
        const before = context.editor.doc;
        clear();
        expect(context.editor.doc).toBe(before);
    });

    it('should remove a whole table and place a text cursor nearby', () => {
        const context = createEditor();
        const {editor} = context;
        selectCells(editor, 0, 3);
        const before = editor.doc;
        required(control(context).onRemoveTableClick)();
        expect(editor.doc.child(0).type.name).toBe('paragraph');
        expect(editor.view.state.selection).toBeInstanceOf(TextSelection);
        editor.doc.check();
        undo(editor.view.state, editor.view.dispatch);
        expect(editor.doc.eq(before)).toBe(true);
        expect(editor.view.state.selection).toBeInstanceOf(TableCellSelection);
    });

    it('should remove only the selected nested table and restore it on undo', () => {
        const context = createEditor({
            initialContent: '#|\n|| Outer |\n\n#|\n|| Inner ||\n|#\n\n||\n|#',
        });
        const {editor} = context;
        let tablePos = 0;
        editor.doc.descendants((node, pos) => {
            if (node.type.name === 'yfm_table' && pos > 0) tablePos = pos;
        });
        expect(tablePos).toBeGreaterThan(0);
        selectCells(editor, 0, 0, tablePos);
        const before = editor.doc;
        required(control(context).onRemoveTableClick)();
        expect(editor.doc.child(0).type.name).toBe('yfm_table');
        expect(editor.doc.textContent).toBe('Outer');
        expect(editor.view.state.selection).toBeInstanceOf(TextSelection);
        editor.doc.check();
        undo(editor.view.state, editor.view.dispatch);
        expect(editor.doc.eq(before)).toBe(true);
        expect(control(context).selection.tablePos).toBe(tablePos);
    });

    it('should apply a retained handler to fresh cells in the same table', () => {
        const context = createEditor();
        selectCells(context.editor, 0);
        const clear = control(context).onClearCellsClick;
        selectCells(context.editor, 3);
        clear();
        expect(context.editor.doc.textContent).toBe('ABC');
    });

    it('should reject a handler when the view is currently read-only', () => {
        const context = createEditor();
        selectCells(context.editor, 0);
        const clear = control(context).onClearCellsClick;
        context.editor.view.setProps({editable: () => false});
        const before = context.editor.doc;
        clear();
        expect(context.editor.doc).toBe(before);
        expect(() => control(context)).toThrow('Cell selection control is not rendered');
    });

    it.each([{enabled: false}, {controls: false}])('should omit the control for %o', (options) => {
        const context = createEditor(options);
        selectCells(context.editor, 0);
        expect(() => control(context)).toThrow('Cell selection control is not rendered');
    });

    it('should reuse the stored decorations until the gesture changes', () => {
        const {editor} = createEditor();
        selectCells(editor, 0, 1);
        const view = editor.view;
        const focus = required(focusPluginKey.get(view.state));
        const decorations = required(focusPluginKey.getState(view.state)).decorations;
        expect(required(focus.props.decorations).call(focus, view.state)).toBe(decorations);
        expect(required(focus.props.decorations).call(focus, view.state)).toBe(decorations);

        const selectionPlugin = required(
            view.state.plugins.find((plugin) => plugin.getState(view.state)?.drag === null),
        );
        const drag = {anchor: 3, tablePos: 0};
        view.dispatch(view.state.tr.setMeta(selectionPlugin, {drag}));
        const draggingState = required(focusPluginKey.getState(view.state));
        const dragging = draggingState.decorations;
        expect(dragging).not.toBe(decorations);
        expect(required(focus.props.decorations).call(focus, view.state)).toBe(dragging);
        view.dispatch(view.state.tr.setMeta(selectionPlugin, {drag}));
        expect(required(focusPluginKey.getState(view.state)).decorations).toBe(dragging);
        view.dispatch(view.state.tr);
        expect(focusPluginKey.getState(view.state)).toBe(draggingState);
    });

    it('should update the table renderer only when the active gesture changes', () => {
        const {editor, storage} = createEditor();
        selectCells(editor, 0, 1);
        const item = required(storage.getItems().find(({id}) => id.startsWith('yfm-table-view')));
        const render = vi.fn();
        item.on('rerender', render);
        const selection = editor.view.state.selection;
        const doc = editor.doc;
        const clear = control({editor, storage}).onClearCellsClick;
        const plugin = required(
            editor.view.state.plugins.find(
                (candidate) => candidate.getState(editor.view.state)?.drag === null,
            ),
        );
        const drag = {anchor: 3, tablePos: 0};

        editor.view.dispatch(editor.view.state.tr.setMeta(plugin, {drag}));
        expect(render).toHaveBeenCalledTimes(1);
        expect(item.render()).toBe(null);
        clear();
        editor.view.dispatch(editor.view.state.tr.setMeta(plugin, {drag}));
        expect(render).toHaveBeenCalledTimes(1);
        editor.view.dispatch(editor.view.state.tr.setMeta(plugin, {drag: null}));
        expect(render).toHaveBeenCalledTimes(2);
        expect(control({editor, storage}).selection.eq(selection)).toBe(true);
        expect(editor.doc).toBe(doc);
        expect(editor.view.state.selection.eq(selection)).toBe(true);
        expect(undoDepth(editor.view.state)).toBe(0);
    });

    it('should remove the table renderer and reject retained actions after destroy', () => {
        const {editor, storage} = createEditor();
        selectCells(editor, 0);
        expect(storage.getItems().some(({id}) => id.startsWith('yfm-table-view'))).toBe(true);
        const clear = control({editor, storage}).onClearCellsClick;
        const state = editor.view.state;
        editor.destroy();
        clear();
        expect(editor.view.state).toBe(state);
        editors.splice(editors.indexOf(editor), 1);
        expect(storage.getItems()).toHaveLength(0);
    });
});

function createEditor({
    enabled = true,
    controls = true,
    headerRows = false,
    extra,
    ...options
}: Pick<WysiwygEditorOptions, 'initialContent' | 'onChange'> & {
    enabled?: boolean;
    controls?: boolean;
    headerRows?: boolean;
    extra?: Extension;
} = {}) {
    const storage = new ReactRenderStorage();
    const editor = new WysiwygEditor({
        initialContent: '#|\n|| A | B ||\n|| C | D ||\n|#',
        ...options,
        extensions: (builder) => {
            builder
                .use(BaseSchemaSpecs, {})
                .use(ReactRendererExtension, storage)
                .use(History, {})
                .use(YfmTable, {controls, headerRows});
            if (enabled) builder.use(TableCellSelectionExtension);
            extra?.(builder);
        },
    });
    editors.push(editor);
    return {editor, storage};
}

function selectCells(editor: WysiwygEditor, first: number, last = first, tablePos = 0) {
    const geometry = tableGeometry(editor.doc, tablePos);
    const cells = geometry.cellsInRect({
        top: 0,
        left: 0,
        bottom: geometry.height,
        right: geometry.width,
    });
    editor.view.dispatch(
        editor.view.state.tr.setSelection(
            TableCellSelection.create(
                editor.doc,
                tablePos + cells[first].offset,
                tablePos + cells[last].offset,
            ),
        ),
    );
}

function control({storage}: ReturnType<typeof createEditor>): CellSelectionControlProps {
    for (const item of storage.getItems()) {
        if (!item.id.startsWith('yfm-table-view')) continue;
        const boundary = item.render();
        if (!isValidElement<{children: React.ReactNode}>(boundary)) continue;
        const node = boundary.props.children;
        if (isValidElement<CellSelectionControlProps>(node) && node.type === CellSelectionControl) {
            return node.props;
        }
    }
    throw new Error('Cell selection control is not rendered');
}

function tableGeometry(doc: Node, tablePos = 0) {
    return required(getTableGeometry(required(doc.nodeAt(tablePos))));
}

async function openMenu(
    type: 'row' | 'column',
    action: 'bg' | 'valign',
    initialContent: string,
    cellIndex = 0,
) {
    const {editor, storage} = createEditor({initialContent});
    const table = required(editor.dom.querySelector('table'));
    const cells = table.querySelectorAll('td');
    // jsdom returns plain objects without toJSON().
    for (const element of [table, ...cells]) {
        vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect());
    }
    cells[cellIndex].dispatchEvent(new MouseEvent('mousemove', {bubbles: true}));
    await renderWithTheme(createElement(ReactRendererComponent, {storage}));
    for (const qa of [`${type}-btn`, `action-cell-${action}`]) {
        const element = required(
            document.querySelector<HTMLElement>(`[data-qa="g-md-yfm-table-${qa}"]`),
        );
        await act(async () => element.click());
    }
    return editor.view;
}

async function renderWithTheme(children: React.ReactNode) {
    const root = createRoot(document.createElement('div'));
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );
    onTestFinished(() => {
        act(() => root.unmount());
        vi.unstubAllGlobals();
    });
    await act(async () => root.render(createElement(ThemeProvider, {children})));
    await act(async () => {
        await new Promise(requestAnimationFrame);
    });
}

function required<T>(value: T | null | undefined): T {
    if (value === null || value === undefined) throw new Error('Expected a test value');
    return value;
}
