# LaTeX editor extension

Edit inline `$…$` and block `$$…$$` formulas with a KaTeX preview in WYSIWYG mode. Toolbar buttons and commands are available for both WYSIWYG and markup.

Requires `@gravity-ui/markdown-editor@^16`, `@gravity-ui/uikit@^8.3.0`, `@diplodoc/latex-extension@^3`, `katex@^0.16.9`, `markdown-it@^15.0.3` and React and React DOM 18 or 19.

## Installation

```bash
npm install @gravity-ui/markdown-editor-yfm-latex-extension @diplodoc/latex-extension@^3 katex@^0.16.9
```

## Usage

```tsx
import {MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {LatexExtension} from '@gravity-ui/markdown-editor-yfm-latex-extension/wysiwyg';
import '@diplodoc/latex-extension/runtime/styles';

export function Editor() {
  const editor = useMarkdownEditor({
    wysiwygConfig: {
      extensions: (builder) => builder.use(LatexExtension, {
        loadRuntimeScript: () => import('@diplodoc/latex-extension/runtime'),
      }),
    },
  });
  return <MarkdownEditorView editor={editor} stickyToolbar={false} />;
}
```

For parsing and serialization, use `LatexSpecsExtension` from `/wysiwyg/specs`. For markup commands, import `wrapToLatexInline` or `wrapToLatexBlock` from `/markup`. See the [setup guide](https://gravity-ui.github.io/markdown-editor/extensions/latex-extension.html) for toolbar and Markdown preview examples.

## Migration from `@gravity-ui/markdown-editor`

See the [migration guide](https://github.com/gravity-ui/markdown-editor/blob/main/docs/how-to-connect-latex-extension.md#migration-from-editor-15).
