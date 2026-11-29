# Columns Markdown plugin

markdown-it plugin for sections of columns.

```ts
import MarkdownIt from 'markdown-it';
import {columnsPlugin} from '@gravity-ui/markdown-plugin-columns';
import '@gravity-ui/markdown-plugin-columns/styles.css';

const md = new MarkdownIt().use(columnsPlugin);
```

```markdown
:::columns{bg-color="blue-light"}
:::columns-item{width="8" valign="middle"}
Text of the wide column
:::
:::columns-item{width="4" bg-color="green-medium"}
Text of the narrow column
:::
:::
```

## Section

| Attribute  | Values                                                                                                                       | Default |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------- | ------- |
| `bg-color` | `gray-light`, `gray-heavy` and `<family>-<shade>`: `green`, `yellow`, `blue`, `red`, `violet` and `light`, `medium`, `heavy` | none    |

The section renders as `div.g-md-columns-plugin` on a grid of 12 tracks, or of 15 tracks for five columns: the `_grid_{12,15}` modifier.
The tracks are separated by an 8 px gap.
Below 600 px of section width, every column takes the full row.

## Column

| Attribute  | Values                                     | Default |
| ---------- | ------------------------------------------ | ------- |
| `width`    | the number of grid tracks the column spans | even    |
| `valign`   | `top`, `middle`, `bottom`                  | `top`   |
| `bg-color` | the values of the section                  | none    |

A column renders as `div.g-md-columns-item-plugin` with the `_width_<n>` modifier and the `data-width` attribute.
The widths of a section are kept when they are whole numbers that fill the grid; otherwise the grid is split evenly.

## Layout

The section stays within its container. Its `_fill_<value>` modifier sets the paddings:

| Value     | Filled            | Paddings                                                                               |
| --------- | ----------------- | -------------------------------------------------------------------------------------- |
| `none`    | nothing           | an outer column has no padding on the outer side, so its text is aligned with the page |
| `columns` | at least a column | every column has a block padding                                                       |
| `section` | the section       | the section has a padding, every column has a block padding                            |

## Colors

The fill colors are Gravity UI tokens, declared on `.g-root` as `--g-md-columns-plugin-bg-color-<value>`.
`gray-light` and `gray-heavy` use `--g-color-base-neutral-light` and `--g-color-base-neutral-heavy`; the families use the `positive`, `warning`, `info`, `danger` and `utility` tokens.

## Parsing

Both blocks are container directives of [`@diplodoc/directive`](https://github.com/diplodoc-platform/directive).
`:::columns-item` is a column only directly inside `:::columns`; elsewhere it remains text.
Blocks between the columns of a section go into columns of their own.
An unknown attribute is skipped, and an unsupported value is replaced with the default.
Section margins are set by `--g-md-columns-plugin-margin-block` (`var(--g-spacing-8) var(--g-spacing-4)` by default): the top margin leaves room for the column handle of the editor.
