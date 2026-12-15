# Folding heading editor extension

A heading with `+` after the `#` signs starts a collapsible section. The section ends at the next heading of the same or a higher level.

```md
##+ Collapsed section

The text under the heading
```

Requires `@gravity-ui/markdown-editor@^16`, `@gravity-ui/uikit@^8.4.0`, `@diplodoc/folding-headings-extension@^1.0.0` and `markdown-it@^15.0.3`.

## Installation

```bash
npm install @gravity-ui/markdown-editor-yfm-folding-heading-extension @diplodoc/folding-headings-extension@^1.0.0
```

## Usage

```tsx
import {MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {FoldingHeading} from '@gravity-ui/markdown-editor-yfm-folding-heading-extension/wysiwyg';

export function Editor() {
  const editor = useMarkdownEditor({wysiwygConfig: {extensions: FoldingHeading}});
  return <MarkdownEditorView editor={editor} stickyToolbar={false} />;
}
```

Add `toolbarFoldingHeadingItem` from the package root to your WYSIWYG selection toolbar to toggle folding on the current heading. For a Markdown preview, see the [setup guide](https://gravity-ui.github.io/markdown-editor/extensions/folding-heading-extension.html).

## Migration from `@gravity-ui/markdown-editor`

See the [migration guide](https://github.com/gravity-ui/markdown-editor/blob/main/docs/how-to-connect-folding-heading-extension.md#migration-from-editor-15).
