##### Extensions / Mermaid Extension

## How to Connect the Mermaid Extension in the Editor

Starting with editor 16, install `@gravity-ui/markdown-editor-yfm-mermaid-extension` to edit Mermaid diagrams.

## Usage

### 1. Install the Packages

```bash
npm install @gravity-ui/markdown-editor@^16 @gravity-ui/markdown-editor-yfm-mermaid-extension @diplodoc/mermaid-extension@^3
```

### 2. Register the WYSIWYG extension

```ts
import {useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {Mermaid} from '@gravity-ui/markdown-editor-yfm-mermaid-extension/wysiwyg';

function useMermaidEditor() {
  return useMarkdownEditor({
    wysiwygConfig: {
      extensions: (builder) => builder.use(Mermaid, {
        loadRuntimeScript: () => import('@diplodoc/mermaid-extension/runtime'),
      }),
    },
  });
}
```

### 3. Render diagrams in a static preview

For an HTML preview, install `@gravity-ui/markdown-viewer` and `@gravity-ui/markdown-viewer-yfm-mermaid-extension`. Register the Mermaid plugin with your Markdown transform and pass the HTML and metadata from the same result to the viewer. Use the same runtime marker in the transform and the viewer.

```tsx
import {transform as mermaid} from '@diplodoc/mermaid-extension';
import transform from '@diplodoc/transform/browser';
import {MarkdownViewer} from '@gravity-ui/markdown-viewer';
import {YfmMermaid} from '@gravity-ui/markdown-viewer-yfm-mermaid-extension';

const runtime = 'mermaid-runtime';

function MermaidPreview({source}: {source: string}) {
  const {result} = transform(source, {
    pluginConfiguration: {
      plugins: [{
        id: 'mermaid',
        plugin: (md) => md.use(mermaid({bundle: false, runtime}), {output: ''}),
      }],
    },
  });

  return (
    <MarkdownViewer html={result.html}>
      <YfmMermaid meta={result.meta} runtime={runtime} />
    </MarkdownViewer>
  );
}
```

If you used `withMermaid` or `useMermaidRuntime`, the viewer extension now loads the runtime. Pass the old `mermaidConfig.theme` through the `theme` prop and settings such as `zoom` through `options`. See the [viewer extension](https://github.com/gravity-ui/markdown-editor/tree/main/packages/viewer-yfm-mermaid-extension) for the available options.

### 4. Add Buttons to the Toolbar

Add `toolbarMermaidItem` to the [toolbar preset](./how-to-customize-toolbars.md) passed to `MarkdownEditorView`. This example adds the button to the slash menu of the built-in `full` preset.

```tsx
import type {ToolbarsPreset} from '@gravity-ui/markdown-editor';
import {ToolbarName as Toolbar, full} from '@gravity-ui/markdown-editor/toolbars';
import {toolbarMermaidItem} from '@gravity-ui/markdown-editor-yfm-mermaid-extension';

const toolbarsPreset: ToolbarsPreset = {
  items: {
    ...full.items,
    mermaid: toolbarMermaidItem,
  },
  orders: {
    ...full.orders,
    [Toolbar.wysiwygSlash]: [[...full.orders[Toolbar.wysiwygSlash].flat(), 'mermaid']],
  },
};
```

## Migration from editor 15

| Previous API | Replacement |
| --- | --- |
| `Mermaid`, `MermaidOptions`, `MermaidAction`, `MermaidEntitySharedState` from the editor's Mermaid extension | Import from `@gravity-ui/markdown-editor-yfm-mermaid-extension/wysiwyg` or the package root. |
| `MermaidSpecs`, its options and node constants | Import from `@gravity-ui/markdown-editor-yfm-mermaid-extension/wysiwyg/specs`. |
| `MarkupCommands.insertMermaidDiagram` | Import `insertMermaidDiagram` from `@gravity-ui/markdown-editor-yfm-mermaid-extension/markup` or the package root. |
| `mermaidItemView`, `mermaidItemWysiwyg`, `mermaidItemMarkup`, `wMermaidItemData`, `mMermaidButton`, `mMermaidItemData` | Use `toolbarMermaidItem` as the complete preset item. For a custom button, `mermaidItemView` is available from the package root. |
| `ActionName.mermaid` | Use the key assigned to the preset item, e.g. `'mermaid'`. |
| `icons.mermaid`, `MermaidIcon` | Import `LogoMermaid` from `@gravity-ui/icons`. |
| `TransformMeta` from `/view/hocs/withMermaid/types` | Use `YfmMermaidProps['meta']` from `@gravity-ui/markdown-viewer-yfm-mermaid-extension`. |
| `withMermaid`, `useMermaidRuntime` | Use [the Mermaid viewer extension](#3-render-diagrams-in-a-static-preview). |
| `menubar.mermaid` translation | The toolbar title uses `insert` in the `mermaid-extension` keyset. |
