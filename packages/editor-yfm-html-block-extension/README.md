# HTML block editor extension

Edit `::: html` blocks with an iframe preview in WYSIWYG mode. A toolbar button and commands are available for WYSIWYG and markup.

Requires `@gravity-ui/markdown-editor@^16`, `@gravity-ui/uikit@^8.3.0`, `@diplodoc/html-extension@^3.0.1` and React and React DOM 18 or 19. The default HTML sanitizer uses `@diplodoc/transform/sanitize` from Transform 5.

## Installation

```bash
npm install @gravity-ui/markdown-editor-yfm-html-block-extension @diplodoc/html-extension@^3.0.1 @diplodoc/transform@^5.0.1
```

## Usage

```tsx
import {htmlBlockDefaultSanitizer} from '@diplodoc/html-extension';
import {MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {YfmHtmlBlock} from '@gravity-ui/markdown-editor-yfm-html-block-extension/wysiwyg';

export function Editor() {
  const editor = useMarkdownEditor({
    wysiwygConfig: {
      extensions: (builder) => builder.use(YfmHtmlBlock, {sanitize: htmlBlockDefaultSanitizer}),
    },
  });
  return <MarkdownEditorView editor={editor} stickyToolbar={false} />;
}
```

For parsing and serialization, use `YfmHtmlBlockSpecs` from `/wysiwyg/specs`. For insertion in markup mode, use `insertYfmHtmlBlock` from `/markup`. The [setup guide](https://gravity-ui.github.io/markdown-editor/extensions/html-block.html) shows how to add the toolbar button and render a Markdown preview.

## Migration from `@gravity-ui/markdown-editor`

See the [migration guide](https://github.com/gravity-ui/markdown-editor/blob/main/docs/how-to-connect-html-extension.md#migration-from-editor-15) for replacement imports, toolbar configuration and static preview.
