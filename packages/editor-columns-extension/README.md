# Columns editor extension

Columns block for [@gravity-ui/markdown-editor](https://github.com/gravity-ui/markdown-editor): a section of one to five columns on a grid.

```ts
import {useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {Columns} from '@gravity-ui/markdown-editor-columns-extension';

const editor = useMarkdownEditor({
  wysiwygConfig: {extensions: (builder) => builder.use(Columns)},
});
```

| Entry point                                                   | Exports                                                                                                  |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `@gravity-ui/markdown-editor-columns-extension`               | `Columns`, the Markdown command `insertColumns`, and the toolbar button `toolbarColumnsItem` for both modes |
| `@gravity-ui/markdown-editor-columns-extension/wysiwyg`       | `Columns` and `toolbarColumnsItem` for the visual editor                                                 |
| `@gravity-ui/markdown-editor-columns-extension/wysiwyg/specs` | `ColumnsSpecs`, `columnsNodeName`, and `columnsItemNodeName`                                             |
| `@gravity-ui/markdown-editor-columns-extension/markup`        | `insertColumns` and `toolbarColumnsItem` for the Markdown editor                                         |

`toolbarColumnsItem` opens a picker of the number of columns and inserts a section with even columns.
In the visual editor, the button is disabled inside a section.

A cursor in a section opens its toolbar: the number of columns, even widths, the section background, copy, and delete.
The handle above a column selects it and opens its menu: background, vertical alignment, a new column before or after it, clearing, and deleting.
Dragging the handle moves the column to another place of the section or of the document; a column outside a section gets a section of its own.
Dragging the divider between two columns moves grid tracks between them; the hint shows the tracks of both columns, and the grid is shown under the section.
A section of 1 to 4 columns has 12 tracks, a section of 5 columns has 15.
When the columns of a section do not fill its grid after an edit, the grid is split evenly.

The editor writes `width` only when the widths are not even.
Syntax and shared styles for WYSIWYG and previews are in `@gravity-ui/markdown-plugin-columns`.
`Columns` imports those styles; previews import `@gravity-ui/markdown-plugin-columns/styles.css`.

`ColumnsSpecs` adds only the schema, Markdown parsing, and serialization, and runs in Node.js.
`Columns` also needs the editor's React renderer, which the standard presets include.
