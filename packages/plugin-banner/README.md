# Banner and Button Markdown plugins

markdown-it plugins for Banner containers and inline buttons.

## Banner

```ts
import MarkdownIt from 'markdown-it';
import {bannerPlugin} from '@gravity-ui/markdown-plugin-banner';
import '@gravity-ui/markdown-plugin-banner/styles.css';

const md = new MarkdownIt().use(bannerPlugin);
```

```markdown
:::banner{height="s" width="m" halign="center" valign="bottom" bg-color="blue-light" bg-image="./.files/photo.jpg" bg-theme="dark" bg-image-blur="true"}

:::
```

| Attribute       | Values                                                                                                     | Default  |
| --------------- | ---------------------------------------------------------------------------------------------------------- | -------- |
| `height`        | `auto` (at least S), `s` 236 px, `m` 300 px, `l` 420 px                                                       | `auto`   |
| `width`         | `s` 740 px, `m` 900 px, `l` 1200 px, `full` (container width)                                              | `m`      |
| `halign`        | `start`, `center`, `end`                                                                                   | `start`  |
| `valign`        | `top`, `center`, `bottom`                                                                                  | `top`    |
| `bg-color`      | `<family>-<saturation>`: `gray`, `green`, `yellow`, `blue`, `red`, `violet` and `light`, `medium`, `heavy` | none     |
| `bg-image`      | an image address, checked as the address of a Markdown image                                               | none     |
| `bg-theme`      | the theme of the content over the image: `system` as the page, `dark` light text, `light` dark text        | `system` |
| `bg-image-blur` | `true`                                                                                                     | none     |

The block is rendered as `div.g-md-banner-plugin` with the modifiers `_height_{auto,s,m,l}` and `_width_{s,m,l,full}`.
The `data-height` and `data-width` attributes of the element and of the opening token hold the same dimensions.
A `halign` or `valign` value other than the default adds the `_halign_<value>` or `_valign_<value>` modifier and the `data-halign` or `data-valign` attribute of the element and of the opening token.
The block is left-aligned; the width is a `max-width`, so the block never exceeds its container.
Sizes are set by `--g-md-banner-plugin-height-{s,m,l}` and `--g-md-banner-plugin-width-{s,m,l}`.
A host that changes them also sets the proportion of the image in the mobile layout with the unitless `--g-md-banner-plugin-image-ratio-width-{s,m,l}` and `--g-md-banner-plugin-image-ratio-height-{s,m,l}`.
Margins are set by `--g-md-banner-plugin-margin-block` (`0 var(--g-spacing-5)` by default) and `--g-md-banner-plugin-margin-inline` (`0` by default).
The corner radius uses `--g-border-radius-2xl` (16 px by default on wide screens).

### Layout

The height includes the inner padding of `--g-md-banner-plugin-padding` (`var(--g-spacing-8)`, 32 px by default).
With `auto`, the banner starts at the S height and grows to fit its content.
S, M and L have fixed heights on screens at least 600 px wide. On narrower screens these are minimum heights, so the title and description can wrap and the banner grows to fit all its content.

For fixed heights, text overflow depends on the mode.

- In static HTML, a title above a description stays on one line and ends with an ellipsis if it overflows. A title without a description can wrap. Multiline text is clipped at whole lines. Browsers that support `line-clamp: auto` also add an ellipsis.
- In WYSIWYG, a title above a description stays on one line and scrolls horizontally. Other titles and all descriptions wrap and scroll vertically when needed.

By default the title and description sit at the top of the block and are aligned to the start.
An image is rendered in the `g-md-banner-plugin__image` frame. The frame takes the right half of the block with an inset of `--g-md-banner-plugin-image-padding` (`var(--g-spacing-2)`, 8 px by default), the image covers the frame (the frame has no padding and the same rounded corners as the image), and the text keeps to the other half with the inner padding on both sides. Center alignment centers each line of the text; a centered text leaves no side for the image, so `banner-image` in such a banner is ignored. With end alignment the lines keep the start alignment: the image moves to the start column, and without an image the text block moves to the end.

On screens narrower than 600 px, the image sits above the text and keeps the proportions of its frame in the wide layout.
The text column fills the width between the `var(--g-spacing-4)` insets, even with end alignment. Centered text stays centered.
By default, the banner has a 24 px corner radius with a background and square corners without one. The image and buttons have a 16 px radius. The description and button labels use 14 px text.
One XL button fills the row. Two buttons share the row equally if both labels fit in half a row. Otherwise they stack, as do three buttons.

### Banner height migration

Earlier versions used S, M and L as minimum heights. The editor wrote `height="s"` even for the default.
To keep all text visible, remove `height` or use `height="auto"`. Auto starts at S, so check short banners that previously used M or L.

`BannerHeight` now includes `'auto'`. Handle it in exhaustive switches and records. For a table of fixed heights, use `Record<Exclude<BannerHeight, 'auto'>, number>` and handle `'auto'` before looking up the height.

### Background

The fill is the `background-color` of the block, set by the `_bg-color_<value>` modifier.
The fill colors are Gravity UI tokens, declared on `.g-root` as `--g-md-banner-plugin-bg-color-<value>`.
`gray-heavy` uses `--g-color-base-neutral-heavy-hover`.

The image is the `background-image` of the block: the `_bg-image` modifier centers and scales it to cover the block, and the address is written into the `style` attribute as `url("…")`: quotes, parentheses, `*` and `\` become CSS escapes.
In the `style` attribute a relative address resolves against the page.
`bg-image-blur` adds the `_bg-image-blur` modifier: a `::before` layer under the content blurs the background of the block by 12 px within the block bounds.
In the mobile layout an `::after` layer repeats the image at the width from the `_width_<value>` modifier and at least the width of the block, anchored by the text alignment: the block shows the part of the image that lay under the text in the wide layout. A full-width block keeps the cover. The `_bg-image` block clips its content to its bounds.
`bg-theme` other than `system` adds `g-root g-root_theme_<theme>` to the block and sets the YFM text, link and inline code colors with Gravity UI tokens: text, links, inline code, and buttons use the fixed theme, and the image stays the same.
Without a fill, the page background of the fixed theme lies under the image.
The theme and blur belong to the image: without `bg-image` they are parsed as the defaults.
Background attributes with default values are not rendered; the others are copied to `data-bg-*` attributes of the element and of the opening token.

### Parsing

The block is a container directive of [`@diplodoc/directive`](https://github.com/diplodoc-platform/directive).
Unknown attributes are skipped. Unsupported values use the default, so `:::banner{height="xl" color="red"}` has automatic height and M width.
The image address goes through `md.normalizeLink` and `md.validateLink`, as the address of a Markdown image; an address they reject, such as `javascript:`, is skipped.
The container parses its child blocks in the same Markdown token stream. The title, description, image and actions must be direct children of a banner. Elsewhere they are ordinary Markdown.
Inline titles and destinations in the opening directive are not supported and remain ordinary Markdown.

## Banner title

```markdown
:::banner

::banner-title[Team portal]{size="1" color="blue"}
:::
```

| Attribute | Values                                                               | Default |
| --------- | -------------------------------------------------------------------- | ------- |
| `size`    | `text` for a paragraph or `1`–`6` for a heading                        | `2`     |
| `color`   | `auto`, `gray`, `yellow`, `orange`, `red`, `green`, `blue`, `violet` | `auto`  |

The title stays out of the Diplodoc table of contents.

The title contains plain text. Use `\[` and `\]` for literal brackets. Empty titles are hidden. Unsupported values use the defaults.

Use `--g-md-banner-title-plugin-font-weight` and `--g-md-banner-title-plugin-margin-block` to customize the title. Check the contrast of colored titles against the banner background.

## Banner content

```markdown
:::banner

:::banner-content
Read the **guide** and open the [portal](/portal).

A second paragraph with ++underlined++ text.
:::

:::
```

The description keeps paragraphs and headings; other blocks move after the banner, images and other inline content move to a paragraph after them. Underlining with `++` requires a plugin such as `markdown-it-ins`. Opening attributes are ignored. Empty descriptions are hidden.

## Banner image

```markdown
:::banner

::banner-image[Project team](https://example.org/images/team.jpg "Team photo")

:::
```

The first image stays in the banner. Extra image directives are ordinary Markdown.

A missing or rejected `src` leaves an empty image frame. Provide `alt` text for an informative image. Leave it empty for a decorative image. The quoted tooltip is optional. Existing `::banner-image{src="…" alt="…" title="…"}` directives are also supported.

Use an absolute URL in Diplodoc builds. The asset pipeline skips banner images.

## Button

Register `buttonPlugin` together with `bannerPlugin`:

```ts
import MarkdownIt from 'markdown-it';
import {bannerPlugin, buttonPlugin} from '@gravity-ui/markdown-plugin-banner';
import '@gravity-ui/markdown-plugin-banner/styles.css';

const md = new MarkdownIt().use(bannerPlugin).use(buttonPlugin);
```

```markdown
:::banner

:::banner-actions
:button[Read more](https://example.com "Example link"){view="action" color="blue" target="_blank"} :button[Ask](/ask){view="outline" color="gray"}
:::

:::
```

A button is an inline directive of the actions, the `:::banner-actions` container. Elsewhere `:button` is text, and Markdown reads the rest of it as usual, such as `[Ask](/ask)` as a link.
Only the first actions container in each banner is used. It holds up to `bannerButtonLimit` (3) buttons separated by spaces or line breaks and renders them in `div.g-md-banner-plugin__actions` (`bannerActionsClassName`), a wrapping row with a 4 px gap. Other content and the buttons after the third are dropped; actions without buttons render nothing.
The label in square brackets is plain text; Markdown inside it is shown as written, and `\]` writes a closing bracket.
The address and the title in parentheses are written and read like those of a Markdown link; the title becomes the `title` attribute.
A button without parentheses has no address. A button without square brackets or with an empty label renders an empty link.

| Attribute | Values                                                         | Default                                               |
| --------- | -------------------------------------------------------------- | ----------------------------------------------------- |
| `view`    | `action`, `normal`, `outline`, `flat`                          | `action`                                              |
| `color`   | `standard`, `gray`, `blue`, `green`, `yellow`, `red`, `violet` | `standard` for action/flat, `gray` for normal/outline |
| `target`  | `_self`, `_blank`, `_parent`, `_top`                           | `_self`                                               |

`action` does not support gray; `normal` and `outline` do not support standard.
Unsupported values use the defaults. Unknown attributes are ignored.
`md.normalizeLink` and `md.validateLink` check the address; an unsafe address is omitted. New-tab links include `rel="noopener noreferrer"`.
Colors use Gravity theme variables; the host application supplies their values.

A button with an address shows the hover fill of its color (`…-hover` variables, `--g-color-base-simple-hover` for `outline` and `flat`), shrinks while pressed and gets an outline on keyboard focus.
The fill and the label color change with a transition; `prefers-reduced-motion: reduce` turns it off.
Every view has a border, transparent except `outline`, so forced-colors mode keeps the boundary.

The size and typography are custom properties; a host overrides them:

| Property                                             | Default                                            |
| ---------------------------------------------------- | -------------------------------------------------- |
| `--g-md-button-plugin-height`                        | `36px`                                             |
| `--g-md-button-plugin-padding`                       | `var(--g-spacing-4)`                               |
| `--g-md-button-plugin-padding-block`                 | `var(--g-spacing-2)`                               |
| `--g-md-button-plugin-border-radius`                 | `var(--g-border-radius-l)`                         |
| `--g-md-button-plugin-font-size`                     | `var(--g-text-body-1-font-size)`                   |
| `--g-md-button-plugin-line-height`                   | `var(--g-text-body-1-line-height)`                 |
| `--g-md-button-plugin-border-width`                  | `1px`                                              |
| `--g-md-button-plugin-focus-outline-width`           | `2px`                                              |
| `--g-md-button-plugin-pressed-scale`                 | `0.96`                                             |
| `--g-md-button-plugin-focus-outline-color`           | `var(--g-color-line-focus)`                        |
| `--g-md-button-plugin-focus-outline-offset`          | `0`                                                |
| `--g-md-button-plugin-transition-duration-transform` | `0.1s`                                             |
| `--g-md-button-plugin-transition-duration-color`     | `0.15s`                                            |

The height is a minimum: a label that does not fit the line wraps, and the button grows.
