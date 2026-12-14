# Quote link editor extension

Edit a Markdown quote with a link to its source.

```md
> [Source title](https://example.com){data-quotelink=true}
>
> Quote text
```

Requires `@gravity-ui/markdown-editor@^16`, `@gravity-ui/uikit@^8.4.0`, `@diplodoc/quote-link-extension@^1.0.1`, `markdown-it@^15.0.3` and React 18 or 19.

## Installation

```bash
npm install @gravity-ui/markdown-editor-yfm-quote-link-extension @diplodoc/quote-link-extension@^1.0.1
```

## Usage

```tsx
import {MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {QuoteLink} from '@gravity-ui/markdown-editor-yfm-quote-link-extension/wysiwyg';

export function Editor() {
  const editor = useMarkdownEditor({wysiwygConfig: {extensions: QuoteLink}});
  return <MarkdownEditorView editor={editor} stickyToolbar={false} />;
}
```

Add `toolbarQuoteLinkItem` from the package root to your toolbar preset to insert quote links in both modes. For a CodeMirror command, import `insertBlockquoteLink` from `@gravity-ui/markdown-editor-yfm-quote-link-extension/markup`.

## Migration from `@gravity-ui/markdown-editor`

See the [migration guide](https://github.com/gravity-ui/markdown-editor/blob/main/docs/how-to-connect-quote-link-extension.md#migration-from-editor-15) for the new import paths.
