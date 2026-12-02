##### Getting started / Editor customization

## How to customize the editor
You can use CSS variables to make editor contents fit your own needs

| **Variable** | **Description** | **CSS Property Type** | **Default** |
| :---:  | :---: | :---: | :---: |
| `--g-md-toolbar-padding` | Toolbar padding | padding | 0px |
| `--g-md-toolbar-sticky-padding` | Toolbar padding in sticky mode | padding | -4px |
| `--g-md-toolbar-sticky-inset` | Toolbar inset in sticky mode | inset | -4px |
| `--g-md-toolbar-sticky-offset` | Toolbar offset in sticky mode | top | 0px |
| `--g-md-toolbar-sticky-border` | Toolbar border in sticky mode | border | 1px solid var(--g-color-line-generic-solid) |
| `--g-md-editor-padding` | Editor contents padding | padding | 0px |

### Reuse a component across editor views

Use `useMarkdownMarkupEditorContext()` in a toolbar item or React extension to access the markup
document in either `MarkdownMarkupEditorView` or `MarkdownEditorView`.

```tsx
import {useMarkdownMarkupEditorContext} from '@gravity-ui/markdown-editor';

function CopyMarkupSource({copyText}: {copyText: (text: string) => void}) {
  const editor = useMarkdownMarkupEditorContext();
  return editor && (
    <button type="button" onClick={() => copyText(editor.getValue())}>Copy markup source</button>
  );
}
```

Pass your clipboard handler as `copyText`. The button reads the document on click.
In the dual-mode example, change “Meeting notes” to “Draft” in WYSIWYG. **Copy markup source**
copies “Meeting notes” until you switch to markup, then copies “Draft”. Switching modes transfers
the active document and can overwrite edits to the inactive mode.
[Working toolbar example](https://github.com/gravity-ui/markdown-editor/blob/main/demo/src/stories/examples/mode-contexts/ModeContexts.tsx).

`MarkdownEditorView` provides both mode contexts for its `editor`. For WYSIWYG, use
`useMarkdownWysiwygEditorContext()`. Both hooks return `null` outside their providers.
Reading a context is lazy. Calling `getValue()` or `replace()` initializes that mode on demand.
For the active document, call `getValue()` on the dual-mode editor. The legacy
`useMarkdownEditorContext()` reads the nearest `MarkdownEditorProvider`.

A standalone view supplies its own mode and sets the other mode's context to `null`,
even when nested in a dual-mode editor. To give a button access to another document,
pass that editor to the button or wrap the button in its mode provider inside the view.

Use `on()` and `off()` on the same mode instance. Each mode reports its own changes, submit,
cancel, and toolbar actions, even while inactive. Both report toolbar visibility and Tab focus
changes. Markup also reports preview visibility, split-mode changes, and fullscreen preview submit.
Mode instances survive mode switches. Changing the editor hook's dependencies creates new instances.
Each standalone or dual-mode editor supports one mounted view.
