# Banner editor extension

Banner block for [@gravity-ui/markdown-editor](https://github.com/gravity-ui/markdown-editor): a block container with independent height and width.

```ts
import {useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {Banner} from '@gravity-ui/markdown-editor-banner-extension';

const editor = useMarkdownEditor({
  handlers: {uploadFile},
  wysiwygConfig: {extensions: (builder) => builder.use(Banner)},
});
```

| Option         | Description                                                                                                          |
| -------------- | -------------------------------------------------------------------------------------------------------------------- |
| `maxImageSize` | Maximum size in bytes of an uploaded background or banner image; without it, the size is not checked                 |
| `imageTypes`   | MIME types of uploaded background and banner images, such as `['image/jpeg', 'image/png']`; any `image/*` without it |

| Entry point                                                  | Exports                                                                                                            |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `@gravity-ui/markdown-editor-banner-extension`               | `Banner`, `Button`, the Markdown command `insertBanner`, and the toolbar button `toolbarBannerItem` for both modes |
| `@gravity-ui/markdown-editor-banner-extension/wysiwyg`       | `Banner`, `Button`, and `toolbarBannerItem` for the visual editor                                                  |
| `@gravity-ui/markdown-editor-banner-extension/wysiwyg/specs` | `BannerSpecs`, `bannerNodeName`, `ButtonSpecs`, and `buttonNodeName`                                               |
| `@gravity-ui/markdown-editor-banner-extension/markup`        | `insertBanner` and `toolbarBannerItem` for the Markdown editor                                                     |

`toolbarBannerItem` inserts the block.
In the visual editor, the button is disabled inside another banner.
A cursor in the block opens a toolbar with settings, copy, and delete.
The title toolbar offers plain text, headings 1 to 6 and text color.
The description has no toolbar of its own: a text selection in it opens the selection menu of the editor, with the text color.
An empty title or description shows a placeholder, which is written into the Markdown markup.
Backspace at the start of the title or description removes the block if that part comes first. Backspace before the first button keeps the buttons.
Delete right before the block selects it, as a note; Backspace or Delete then removes the block, and the cursor goes to the next block.
Delete right before an image of the block selects it, as a button; Backspace or Delete on a selected image removes the picture, and the next press removes the empty image; the image switch then adds an empty image. The delete button of the image removes only the picture.
Otherwise, at the edge of a part or of the block, Backspace and Delete with any modifier move the cursor to the nearest text, for example from the start of the description to the end of the title, and move no content; an empty line next to the block is removed.
In the actions of the block, Backspace and Delete with a modifier act as without it: they select the next button or remove the selected one.
A line of the block left without text and buttons, such as actions after the removal of their last button, is removed, and the cursor moves to the end of the part before it.
Left and Right move between the parts of the block. At a button, one press selects it and the next moves past it. Ctrl, Command and Option also work at these boundaries.
The toolbars of the block have the height of the selection menu of the editor.
With the block selected or the cursor inside or next to it, Tab and Shift+Tab focus its controls; lists, tables, and code blocks inside the block handle these keys first.
The settings panel stays at the top right of the available viewport. It grows with the content and scrolls internally only when the content no longer fits.
Set the following CSS variables on `:root` or the popup portal container. The offsets reserve space for the host application. The gap applies to the top, right and bottom edges of the remaining area.

```css
:root {
    --g-md-banner-settings-top-offset: 0px;
    --g-md-banner-settings-right-offset: 0px;
    --g-md-banner-settings-bottom-offset: 0px;
    --g-md-banner-settings-gap: 8px;
}
```

These are the defaults. For a page header ending 52 px from the top, set `--g-md-banner-settings-top-offset: 52px`. With the default gap, the panel starts 60 px from the top.

Set `--g-md-banner-settings-swatch-border-radius` to change the corner radius of all color samples. The background palette, background preview and button color samples all default to `--g-border-radius-xs`.
The banner uses `--g-md-banner-plugin-padding` for the inner padding and `--g-md-banner-title-plugin-margin-block` for the title margins. The title has no top margin by default.

The alignment controls set `valign` and `halign`. Each change is a separate undo step. Markdown omits the default values.
Center alignment turns the image off and disables its switch; another horizontal alignment turns that image back on. An image pasted into a centered block is removed.
Opening the panel focuses the height select; Escape or the close button closes it and returns focus to the settings button.
Each height or width change is a separate undo step.
Auto is the default height. It starts at S and grows with the content.
On screens narrower than 600 px, S, M and L are minimum heights and the banner grows to fit all its content.
On wider screens, S, M and L have fixed heights. In WYSIWYG, a title above a description stays on one line and scrolls horizontally.
Other titles and all descriptions wrap and scroll vertically when needed.
The switches of the panel turn the title, the description, the buttons, and the image on and off; each switch is one undo step.
Each button switch turns its own button on and off, and the other buttons stay in place; without the `Button` extension the button switches are disabled.
The editor remembers hidden parts and buttons until the banner is removed or the document is reloaded. When undo or a manual edit changes the button count, the switches follow the new order.
The Background field of the panel opens the Background popup with the Fill and Image tabs and the Reset button.
When an image is set, the Blur background checkbox appears below the Background field in the settings panel.
Choosing a color removes `bg-image`, `bg-theme`, and `bg-image-blur`; setting an image keeps the color; Reset and the clear button of the field remove all `bg-*` attributes.
Each background change is one undo step.
The popup opens with focus on the active tab. The palette has one Tab stop, and arrow keys, Home, and End move focus and select a color.
The Image tab shows the upload hint and the Upload button when the editor provides an `uploadFile` handler. Without the handler, it shows a link field.
A file of `imageTypes` up to `maxImageSize` is uploaded; another file shows an error and leaves the document unchanged.
The hint of the form lists the formats of `imageTypes` and the `maxImageSize` limit.
With an image, the Image tab shows a scaled-down banner in the light or dark page theme, the file with a replace button that opens the form again, and the text color.
An address is written into `bg-image` only if it passes the address check; an uploaded one also requires that the banner still exists, and a newer upload into the same banner discards the older one.
Closing the popup, choosing a fill, using Reset, or changing the image or fill with Undo discards a pending upload.
The Upload button receives focus when replacing a file or after a failed upload.

The editor writes `height` and `width`, including default values, and background attributes other than the defaults.
Earlier versions saved `height="s"` even for the default. To show all text in an existing banner, select Auto or remove `height` in Markdown.

Syntax, sizes, and shared styles for WYSIWYG and previews are in `@gravity-ui/markdown-plugin-banner`.
`Banner` imports those styles; previews import `@gravity-ui/markdown-plugin-banner/styles.css`.
Child blocks remain editable and are preserved when changing dimensions, copying, or switching modes.
A new block holds a title, a description, one button and an empty image; in the visual editor the title and the description are empty, the button appears with the `Button` extension, and insertion puts the cursor into the title. In the Markdown editor the block holds the placeholder texts.
A block without parts holds an empty paragraph.
As with a button, the selection of an empty image shows the upload window under it, and the focus stays in the editor. A click on the image, or Enter while it is selected, moves the focus into the window.

`BannerSpecs` adds only the schema, Markdown parsing, and serialization, and runs in Node.js.
`Banner` also needs the editor's React renderer, which the standard presets include.

## Button

`Button` is a separate extension from the same package:

```ts
import {Button, Banner} from '@gravity-ui/markdown-editor-banner-extension';

const editor = useMarkdownEditor({
  wysiwygConfig: {extensions: (builder) => builder.use(Banner).use(Button)},
});
```

Register `buttonPlugin` from `@gravity-ui/markdown-plugin-banner` in the Markdown preview.

A button is an inline node: `:button[Read more](/page){view="action" color="blue"}`.
It lives in the actions of a banner, the `:::banner-actions` container: up to three buttons with optional spaces between them. Markdown uses one space between buttons. Outside the actions `:button` is text.
The button is an atom: its selection shows the settings window under it, and the focus stays in the editor. A click on the button, or Enter while it is selected, moves the focus into the window.
The window holds the label field, the style list with a preview of the style under the pointer, the link field, and the "Open in a new tab" switch.
The label is plain text without formatting. Each change is a separate undo step.
The link field shows an error for an address that the Markdown parser of the editor rejects, such as `javascript:`, and keeps the previous address.
Closing the window saves the label and the link. Escape, Enter, Tab after the last field, and Shift+Tab before the first field return focus to the editor. Clicking the button does not follow the link.
Backspace after a button and Delete before it select the button; the next press removes it.

The editor always writes `view` and `color`, and `target` when it differs from `_self`. The address and the title are written in parentheses when the address is set.

An empty button shows the text "Button" in the visual editor and saves it as the label. Change the text with the editor `placeholder` option: `{placeholder: {button: 'Open'}}`.
