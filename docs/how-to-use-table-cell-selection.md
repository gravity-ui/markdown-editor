##### Getting started / Table cell selection and clipboard

## Table cell selection and clipboard

Enable cell selection for Markdown, YFM and custom tables. The option defaults to `false`.

```ts
const editor = useMarkdownEditor({
    wysiwygConfig: {tableCellSelection: true},
});
```

Drag across cells or use Shift+click to select a rectangle. Read-only editors allow Copy only.

### Copy, Cut and Paste

- **Copy** keeps cell content and supported formatting. Copies within the same table type preserve custom attributes.
- **Cut** removes the whole table, complete rows or complete columns, in that order. Other selections have their cells cleared.
- **Backspace and Delete**, including Ctrl/Cmd variants, clear selected cells first. If all selected cells are already empty, they remove the whole table, complete rows or complete columns. Other selections are only cleared. Markdown keeps its header and at least one body row: a selection that would remove either is only cleared, unless the whole table is selected. Tables without a matrix adapter only support clearing.
- **Paste** starts at the top-left selected cell and adds missing rows below and columns on the right. A smaller source leaves other cells unchanged. A larger source can replace cells outside the selection.
- Partly covered merged cells keep their spans. Otherwise, compatible source spans can replace them. Existing spans do not grow.
- Cut and Paste each have a separate Undo step.

Clearing keeps cell attributes and selection. Removing rows or columns places the cursor in a nearby cell; removing a table places it nearby. Each keyboard change has a separate Undo step. Spaces, images, lists and extra empty paragraphs are cleared before removal.

If the pasted cells form a rectangle, they stay selected, even in a separate table. Typing replaces their content. If the result has an irregular shape, typing continues in the first pasted cell. With cell selection enabled, a pasted standalone 1×1 table stays a table.

For Markdown and YFM, source formatting after parsing overrides supported target properties; missing properties keep target values. New cells inherit formatting from the nearest original cell. New rows are data rows.

On the first WYSIWYG save, legacy YFM cell alignment is written as `halign` and `valign`. Transform 5.0.1 ignores the old `bottom-center`, `middle-left`, `middle-center` and `middle-right` values. After saving, the viewer applies the alignment. For example, `align="bottom-center"` becomes `halign="center" valign="bottom"`.

YFM keeps pasted blocks; Markdown joins inline content with spaces and keeps column alignment. New columns use the last column alignment. Unsupported formatting and custom metadata may be lost between table types. If content or growth is not supported, Paste tries a separate source table after the target, if the schema and parent allow it. Otherwise, the document stays unchanged. Separate tables prefer their source format.

A cursor in a Markdown cell or a YFM cell with one paragraph also supports table paste. For example, pasting a 1×1 table with `x` at `ab|cd` replaces the whole cell with `x`. For a YFM cell with several blocks, select cells or touch every block with a text selection. In such cells, partial text selections keep ordinary paste. Code and mixed content also use ordinary paste.

If the source table type is unavailable, the editor tries clipboard HTML. When Markdown parses an HTML table, merged cells expand into separate cells with content only in the top-left cell. Paragraphs in each cell join with spaces.

### Custom tables

Register your node specs, parsers and serializers, then attach the helper to the table spec:

```ts
import {createTableAdapter} from '@gravity-ui/markdown-editor/wysiwyg/utils';

builder.overrideNodeSpec('customTable', (spec) => ({
    ...spec,
    ...createTableAdapter({
        table: 'customTable',
        row: 'customRow',
        cell: 'customCell',
    }),
}));
```

The helper supports `table → row → cell` or `table → body → row → cell`. For the second form, add `body: 'customBody'`. It supports one cell type with inline or block content. Block conversion uses the editor's `paragraph` node. No matrix callbacks are needed.

The helper keeps source cell attributes for the same cell type and uses schema defaults for new empty cells. It does not merge target formatting. For other table types, cell formatting comes from HTML through the destination cell's `parseDOM` rules. Selectors must match a standalone cell; rules with a parent context are skipped. Without a matching rule, default attributes apply. Content stays in ProseMirror nodes.

Multiple sections, different header cell types and cell wrappers need a separate implementation. The underlying `tableMatrix` contract is internal, not a supported public API.

For consumers upgrading to v16, the deep import `@gravity-ui/markdown-editor/_/wysiwyg/extensions/yfm/YfmTable/matrix-html.js` no longer exports `mergeCellStyles`.

### Limits

The helper requires a complete grid of at most 1,000,000 positions. YFM allows a colspan of at most 1,000 and at most 1,000,000 additional positions from spans. These limits apply to matrix clipboard operations and document geometry. Growth allows at most 10,000 new empty cells outside the pasted area.

Outside tables, a table that is valid for the schema but has unsupported geometry uses ordinary insertion and keeps its content and spans. Its cells are not selected. Paste into existing cells has no such fallback.

## Selected YFM cell controls

With `tableCellSelection: true`, selected YFM cells show a **Cell actions** button when YFM `controls` are enabled. It also works for one selected cell and inside nested tables. Markdown tables keep their existing controls. The button is hidden during a selection drag and in read-only editors.

The menu can clear cells, insert one row or column at the selection boundary, and remove rows, columns or the whole table. Complete row and column selections show only their matching removal action. An inner rectangle offers both. Selecting the entire table offers **Remove table**. Removing rows or columns also removes cells outside the rectangle in those rows or columns.

**Merge cells** combines two or more selected cells within the header or within the body. The top-left cell keeps its background and alignment. It receives the content in row order, including lists and nested tables. A cell containing just one plain empty paragraph is skipped. The merged cell stays selected. The rectangle can span up to 1,000 columns and 65,534 rows. The menu hides Merge if the result exceeds the YFM geometry limit.

**Split cells** divides each selected merged cell into single cells and selects the whole rectangle. Each part keeps its original cell's background and alignment. Only the top-left part keeps the content. Split can add up to 10,000 cells in total. The menu hides Split if a required attribute has no default value and new cells do not inherit it. Each action closes the menu and returns focus to the editor. Undo restores the previous cells and selection.

For small edits, plugins can map decorations in neighboring cells and in text kept in its original cell. For large edits, including a split with many separate changes in a wide row, the editor can replace the range from the first changed row to the last in one step to limit memory use. Plugins may need to recreate decorations inside that range.

The menu includes a background palette. Mixed backgrounds leave all samples unselected. **No color** is selected when all selected cells have no background. Clearing cells preserves their attributes, including background and spans.

To show cell colors in rendered HTML, import `@gravity-ui/markdown-editor/styles/markdown.css` and wrap the content in an element with the `yfm` class. These styles use UIKit theme colors. You can also style the `cell-bg-*` classes in your application.

After clearing cells or choosing a background, focus returns to the editor and cell selection stays. Inserting or removing rows and columns selects content in the resulting cell, or a nearby position if that content cannot be selected. Removing the whole table places the cursor nearby. Each change has its own Undo step; choosing the current color makes no change. Escape closes the menu and returns focus to the editor. Another Escape leaves cell selection.

The button follows the visible selection on scroll and resize, including RTL layouts. Scrolling closes the menu. When the selection leaves the visible area, the button hides; it returns without opening the menu when the selection is visible again. Try the controls in **Examples / Table cell selection**.
