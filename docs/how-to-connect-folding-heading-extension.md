##### Extensions / Folding heading extension

## How to Connect the Folding Heading Extension in the Editor

Starting with editor 16, install `@gravity-ui/markdown-editor-yfm-folding-heading-extension` to edit collapsible Markdown sections such as `##+ Section`.

## Installation

```bash
npm install @gravity-ui/markdown-editor@^16 @gravity-ui/markdown-editor-yfm-folding-heading-extension @diplodoc/folding-headings-extension@^1.0.0 markdown-it@^15.0.3
```

## Editor and toolbar

Register `FoldingHeading` in the WYSIWYG config. To toggle folding on the current heading, add `toolbarFoldingHeadingItem` to the selection toolbar in your [toolbars preset](./how-to-customize-toolbars.md).

```tsx
import {MarkdownEditorView, type ToolbarsPreset, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {ToolbarName as Toolbar, full} from '@gravity-ui/markdown-editor/toolbars';
import {FoldingHeading, toolbarFoldingHeadingItem} from '@gravity-ui/markdown-editor-yfm-folding-heading-extension/wysiwyg';

const [firstGroup, ...otherGroups] = full.orders[Toolbar.wysiwygSelection];
const toolbarsPreset: ToolbarsPreset = {
  items: {...full.items, foldingHeading: toolbarFoldingHeadingItem},
  orders: {
    ...full.orders,
    [Toolbar.wysiwygSelection]: [['foldingHeading', ...firstGroup], ...otherGroups],
  },
};

export function Editor() {
  const editor = useMarkdownEditor({wysiwygConfig: {extensions: FoldingHeading}});
  return <MarkdownEditorView editor={editor} toolbarsPreset={toolbarsPreset} stickyToolbar={false} />;
}
```

For parsing and serialization without the editor UI, register `FoldingHeadingSpecs` from `@gravity-ui/markdown-editor-yfm-folding-heading-extension/wysiwyg/specs` after the editor's `YfmHeadingSpecs`.

## Markdown preview

In a Diplodoc Transform 5 browser preview, register the folding headings plugin and load its runtime and styles. Pass the HTML to your [preview component](./how-to-add-preview.md).

```ts
import {transform as foldingHeadings} from '@diplodoc/folding-headings-extension';
import transform from '@diplodoc/transform/browser';
import '@diplodoc/folding-headings-extension/runtime';
import '@diplodoc/folding-headings-extension/runtime/styles.css';

export function renderFoldingHeadingHtml(source: string) {
  const {result} = transform(source, {
    pluginConfiguration: {
      plugins: [{id: 'folding-headings', plugin: foldingHeadings({bundle: false})}],
    },
  });
  return result.html;
}
```

## Migration from editor 15

Register `YfmHeadingSpecs` **before** `FoldingHeadingSpecs` in custom presets. The extension adds `folded` to the existing heading schema. For the editor's `full` toolbar preset, add the button back to the selection toolbar as shown above.

The replacement paths below are relative to `@gravity-ui/markdown-editor-yfm-folding-heading-extension`.

| Previous API | Replacement |
| --- | --- |
| `FoldingHeading` from `/extensions/additional/FoldingHeading/index.js` | Import `FoldingHeading` from the package root or `/wysiwyg`. |
| `FoldingHeadingSpecs` from `/extensions/additional/FoldingHeading/FoldingHeadingSpec/index.js` | Import `FoldingHeadingSpecs` from `/wysiwyg/specs`. |
| `YfmHeadingAttr.Folding` | Use `FoldingHeadingAttr.Folding` from `/wysiwyg/specs`. |
| `renderYfmHeadingMarkup` in a custom heading serializer | Register the serializer after `FoldingHeadingSpecs`. Pass `renderFoldingHeadingMarkup` from `/wysiwyg/specs` to `headingToMarkdown` as `renderMarkup` to preserve the `+` marker. |
| `toggleHeadingFoldingItemView`, `toggleHeadingFoldingItemWysiwyg` from `/toolbars` | Use `toolbarFoldingHeadingItem` from the package root or `/wysiwyg` as the complete preset item. For a custom button, both parts are available from the package root. |
| `ActionName.foldingHeading` | Use the key assigned to the preset item, e.g. `'foldingHeading'`. |
| `icons.foldingHeading`, `FoldingHeadingIcon` | Import `ArrowChevronRight` from `@gravity-ui/icons`. |
| `folding-heading` and `folding-heading__hint` in the editor's `menubar` keyset | Use the same keys in the `folding-heading-extension` keyset. |
