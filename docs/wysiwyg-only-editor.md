##### Getting started / WYSIWYG-only editor

## WYSIWYG-only editor

Use this editor to edit formatted text and save it as Markdown. Call `editor.getValue()` to read the current Markdown.

```tsx
import {MarkdownWysiwygEditorView, useMarkdownWysiwygEditor} from '@gravity-ui/markdown-editor';

function Editor() {
  const editor = useMarkdownWysiwygEditor({initial: {markup: '## Notes'}});

  return (
    <MarkdownWysiwygEditorView
      editor={editor}
      stickyToolbar
      contenteditableAttributes={{'aria-label': 'Document'}}
    />
  );
}
```

The hook reads `initial.markup` when it creates the editor. To open another document,
pass `[documentId]` as the second argument. A new ID creates a new editor.
Each editor can show one view at a time. Unmounting only the view keeps the text and undo history.

In a custom toolbar button, use `useMarkdownWysiwygEditorContext()` to get this editor.
`useMarkdownEditorContext()` reads the nearest dual-mode provider, which may belong to another editor.
Inside this view, `useMarkdownMarkupEditorContext()` returns `null` even if an outer editor provides that mode.
To target another document, pass its editor to the button or wrap the button in its mode provider inside the view.

The same button can read and edit the WYSIWYG document inside a dual-mode view, even while markup
is active. See [Reuse a component across editor views](./how-to-customize-the-editor.md#reuse-a-component-across-editor-views).

To change the toolbars, pass `toolbarsPreset` to the view. Start with `wysiwygToolbarsPresets`
from `@gravity-ui/markdown-editor/toolbars`.

Set `experimental.tabFocusMode` to `true` to let users switch between indenting text and moving focus with Tab.
To start with keyboard navigation, set `initial.tabFocusMode` to `'focus'`.

See the [example with a custom toolbar and error recovery](https://github.com/gravity-ui/markdown-editor/blob/main/demo/src/stories/examples/wysiwyg-only/WysiwygOnly.tsx).
