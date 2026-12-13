# Mermaid editor extension

Mermaid diagrams for [@gravity-ui/markdown-editor](https://github.com/gravity-ui/markdown-editor): editing of fenced `mermaid` code blocks in the visual editor and a toolbar button for both modes.

Requires `@gravity-ui/markdown-editor` 16, `@gravity-ui/uikit` 8.3 or higher in version 8, `@diplodoc/mermaid-extension` 3, and React and React DOM 18 or 19.

## Installation

```bash
npm install @gravity-ui/markdown-editor-yfm-mermaid-extension @diplodoc/mermaid-extension
```

## Usage

```ts
import {useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {Mermaid} from '@gravity-ui/markdown-editor-yfm-mermaid-extension/wysiwyg';

const editor = useMarkdownEditor({
  wysiwygConfig: {
    extensions: (builder) =>
      builder.use(Mermaid, {
        loadRuntimeScript: () => import('@diplodoc/mermaid-extension/runtime'),
      }),
  },
});
```

Use `toolbarMermaidItem` for both modes. A single-mode editor can import it from `/wysiwyg` or `/markup`. For parsing and serialization alone, import `MermaidSpecs` from `/wysiwyg/specs`.

## Migration from `@gravity-ui/markdown-editor`

See the [migration guide](https://github.com/gravity-ui/markdown-editor/blob/main/docs/how-to-connect-mermaid-extension.md#migration-from-editor-15) for the new import paths.
