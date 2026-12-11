##### Extensions / Quote link extension

## How to Connect the Quote Link Extension in the Editor

Starting with editor 16, install `@gravity-ui/markdown-editor-yfm-quote-link-extension` to edit quotes with a link to their source.

## Installation

The package supports React 18 and 19. In your React application, install the editor and the Markdown packages it uses for quote links.

```bash
npm install @gravity-ui/markdown-editor@^16 @gravity-ui/markdown-editor-yfm-quote-link-extension @diplodoc/quote-link-extension@^1.0.1 markdown-it@^15.0.3
```

## Editor and toolbar

Register `QuoteLink` in the WYSIWYG config. To insert a quote link from either toolbar, add `toolbarQuoteLinkItem` to the preset passed to `MarkdownEditorView`. This example places the button at the end of both main toolbars.

```tsx
import {MarkdownEditorView, type ToolbarsPreset, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {ToolbarName as Toolbar, commonmark} from '@gravity-ui/markdown-editor/toolbars';
import {QuoteLink, toolbarQuoteLinkItem} from '@gravity-ui/markdown-editor-yfm-quote-link-extension';

const toolbarsPreset: ToolbarsPreset = {
  items: {...commonmark.items, quoteLink: toolbarQuoteLinkItem},
  orders: {
    ...commonmark.orders,
    [Toolbar.wysiwygMain]: [...commonmark.orders[Toolbar.wysiwygMain], ['quoteLink']],
    [Toolbar.markupMain]: [...commonmark.orders[Toolbar.markupMain], ['quoteLink']],
  },
};

export function Editor() {
  const editor = useMarkdownEditor({wysiwygConfig: {extensions: QuoteLink}});
  return <MarkdownEditorView editor={editor} toolbarsPreset={toolbarsPreset} stickyToolbar={false} />;
}
```

For a single-mode toolbar, import `toolbarQuoteLinkItem` from `/wysiwyg` or `/markup`. To insert a quote link directly in CodeMirror, call `insertBlockquoteLink(view)` from `/markup` with the editor view. For parsing and serialization without the editor UI, register `QuoteLinkSpecs` from `/wysiwyg/specs`.

## Markdown preview

If your application renders a preview with Diplodoc Transform 5, add the quote link plugin to its browser transform and load the stylesheet in the preview. Pass the resulting HTML to your [preview component](./how-to-add-preview.md).

```ts
import {transform as quoteLink} from '@diplodoc/quote-link-extension';
import transform from '@diplodoc/transform/browser';
import '@diplodoc/quote-link-extension/runtime/styles.css';

export function renderQuoteLinkHtml(source: string) {
  const {result} = transform(source, {
    pluginConfiguration: {
      plugins: [{id: 'quote-link', plugin: quoteLink({bundle: false})}],
    },
  });
  return result.html;
}
```

## Migration from editor 15

The replacement paths below are relative to `@gravity-ui/markdown-editor-yfm-quote-link-extension`.

| Previous API | Replacement |
| --- | --- |
| `QuoteLink` from `/extensions/additional/QuoteLink` | Import `QuoteLink` from the package root or `/wysiwyg`. |
| `QuoteLinkSpecs`, `QuoteLinkAttr`, `quoteLinkNodeName`, `quoteLinkType`, `isQuoteLinkNode` | Import the same names from `/wysiwyg/specs`. |
| `MarkupCommands.insertBlockquoteLink` | Import `insertBlockquoteLink` from the package root or `/markup`. |
| `quoteLinkItemView`, `quoteLinkItemWysiwyg`, `quoteLinkItemMarkup` from `/toolbars` | Use `toolbarQuoteLinkItem` from the package root as the complete preset item. For a custom button, all three parts are available from the package root. |
| `ActionName.quoteLink` | Use the key assigned to the preset item, e.g. `'quoteLink'`. |
| `icons.quoteLink`, `QuoteLinkIcon` | Import `CircleLink` from `@gravity-ui/icons`. |
| `menubar.quotelink` translation | The toolbar title uses `insert` in the `quote-link-extension` keyset. |
