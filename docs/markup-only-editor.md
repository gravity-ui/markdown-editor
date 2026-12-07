##### Getting started / Markup-only editor

## Markup-only editor

Use this editor to write Markdown source. Call `editor.getValue()` to read the current text.

```tsx
import {MarkdownMarkupEditorView, useMarkdownMarkupEditor} from '@gravity-ui/markdown-editor';

function Editor() {
  const editor = useMarkdownMarkupEditor({initial: {markup: '## Notes'}});

  return (
    <MarkdownMarkupEditorView
      editor={editor}
      stickyToolbar
      contenteditableAttributes={{'aria-label': 'Markdown source'}}
    />
  );
}
```

The hook reads `initial.markup` when it creates the editor. To open another document,
pass `[documentId]` as the second argument. A new ID creates a new editor.
Each editor can show one view at a time. Unmounting only the view keeps the text and undo history.

In a custom toolbar button, use `useMarkdownMarkupEditorContext()` to get this editor.
`useMarkdownEditorContext()` reads the nearest dual-mode provider, which may belong to another editor.
Inside this view, `useMarkdownWysiwygEditorContext()` returns `null` even if an outer editor provides that mode.
To target another document, pass its editor to the button or wrap the button in its mode provider inside the view.

The same button can read and edit the markup document inside a dual-mode view, even while WYSIWYG
is active. See [Reuse a component across editor views](./how-to-customize-the-editor.md#reuse-a-component-across-editor-views).

Set `experimental.tabFocusMode` to `true` to let users switch between indenting text
and moving focus with Tab. To start with keyboard navigation, set `initial.tabFocusMode` to `'focus'`.

## Add a preview

Pass `markupConfig: {renderPreview, splitMode: 'horizontal'}` to the hook.
In `renderPreview({getValue})`, pass `getValue()` to your Markdown renderer.
Users can open **Preview** or turn on **Split mode** in Settings to see the preview while they type.
To start with the preview beside the source, set `initial.splitModeEnabled` to `true`.

See the [example with a preview renderer](https://github.com/gravity-ui/markdown-editor/blob/main/demo/src/stories/examples/markup-only/MarkupOnly.tsx).
