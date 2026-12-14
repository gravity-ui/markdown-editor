##### Extensions / Latex extension

## How to Connect the LaTeX Extension in the Editor

Install the formula extension alongside editor 16. The extension supports inline `$…$` and block `$$…$$` formulas.

```bash
npm install @gravity-ui/markdown-editor@^16 @gravity-ui/markdown-editor-yfm-latex-extension @diplodoc/latex-extension@^3 katex@^0.16.9
```

## Editor and toolbar

Register `LatexExtension` in the WYSIWYG config. The standard editor presets provide the React renderer it uses. This example adds both formula buttons to the WYSIWYG slash menu and the markup toolbar. Keep the existing groups of the [toolbar preset](./how-to-customize-toolbars.md) used by your editor.

```tsx
import {MarkdownEditorView, type ToolbarsPreset, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {ToolbarName as Toolbar, full} from '@gravity-ui/markdown-editor/toolbars';
import {
  LatexExtension,
  latexBlockItemMarkup, latexBlockItemView, latexBlockItemWysiwyg,
  latexInlineItemMarkup, latexInlineItemView, latexInlineItemWysiwyg,
} from '@gravity-ui/markdown-editor-yfm-latex-extension';
import '@diplodoc/latex-extension/runtime/styles';

const formulas = ['latexInline', 'latexBlock'];
const toolbarsPreset: ToolbarsPreset = {
  items: {
    ...full.items,
    latexInline: {view: latexInlineItemView, wysiwyg: latexInlineItemWysiwyg, markup: latexInlineItemMarkup},
    latexBlock: {view: latexBlockItemView, wysiwyg: latexBlockItemWysiwyg, markup: latexBlockItemMarkup},
  },
  orders: {
    ...full.orders,
    [Toolbar.wysiwygSlash]: [...full.orders[Toolbar.wysiwygSlash], formulas],
    [Toolbar.markupMain]: [...full.orders[Toolbar.markupMain], formulas],
  },
};

export function Editor() {
  const editor = useMarkdownEditor({
    wysiwygConfig: {
      extensions: (builder) => builder.use(LatexExtension, {
        loadRuntimeScript: () => import('@diplodoc/latex-extension/runtime'),
      }),
    },
  });
  return <MarkdownEditorView editor={editor} toolbarsPreset={toolbarsPreset} stickyToolbar={false} />;
}
```

For a schema and serializer without the UI, register `LatexSpecsExtension` from `@gravity-ui/markdown-editor-yfm-latex-extension/wysiwyg/specs` alongside your base schema.

## Markdown preview

Install the viewer packages if your [markup preview](./how-to-add-preview.md) uses `MarkdownViewer`.

```bash
npm install @diplodoc/transform@^5 @gravity-ui/markdown-viewer @gravity-ui/markdown-viewer-yfm-latex-extension
```

Register the LaTeX plugin in the Transform 5 browser configuration. Pass the HTML to `MarkdownViewer` and the metadata to `YfmLatex`.

```tsx
import {useMemo} from 'react';
import {transform as latex} from '@diplodoc/latex-extension';
import transform from '@diplodoc/transform/browser';
import {MarkdownViewer} from '@gravity-ui/markdown-viewer';
import {YfmLatex} from '@gravity-ui/markdown-viewer-yfm-latex-extension';
import '@diplodoc/transform/styles';

export function Preview({source}: {source: string}) {
  const {result} = useMemo(() => transform(source, {
    pluginConfiguration: {
      plugins: [{
        id: 'latex',
        plugin: (md) => md.use(latex({bundle: false, validate: false}), {output: ''}),
      }],
    },
  }), [source]);

  return (
    <MarkdownViewer html={result.html}>
      <YfmLatex meta={result.meta} />
    </MarkdownViewer>
  );
}
```

## Migration from editor 15

If you used `@gravity-ui/markdown-editor-latex-extension`, update the dependency and imports to `@gravity-ui/markdown-editor-yfm-latex-extension`.

The replacement paths below are relative to `@gravity-ui/markdown-editor-yfm-latex-extension`.

| Previous API | Replacement |
| --- | --- |
| `Math`, `MathOptions` from `/extensions/additional/Math` | `LatexExtension`, `LatexExtensionOptions` from `/wysiwyg`. |
| `MathSpecs`, `MathNode`, `mathIType`, `mathBType` | `LatexSpecsExtension`, `LatexNodeName`, `LatexNodeType.Inline`, `LatexNodeType.Block` from `/wysiwyg/specs`. For a single enum member in a type annotation, use `typeof LatexNodeName.Inline` or `typeof LatexNodeName.Block`. |
| `MathInlineNodeView`, `MathBlockNodeView` | `LatexInlineNodeView`, `LatexBlockNodeView` from `/wysiwyg`. |
| Editor CSS selectors such as `.math-inline`, `.math-block` and `.math-active` | Use `.g-md-latex-inline`, `.g-md-latex-block` and `.g-md-latex-nodeview_active`. The Diplodoc runtime still uses `.yfm-latex`. |
| WYSIWYG actions `addMathInline`, `toMathBlock` | `addLatexInline`, `toLatexBlock`. |
| `isLatexMode`, `parseLatexFormulas` | Import the same functions from `/wysiwyg/utils`. |
| `MarkupCommands.wrapToMathInline`, `MarkupCommands.wrapToMathBlock` | `wrapToLatexInline`, `wrapToLatexBlock` from `/markup`. |
| `mathInlineItemView`, `mathBlockItemView`, `mathListItemView` from `/toolbars` | `latexInlineItemView`, `latexBlockItemView`, `latexListItemView` from the package root. |
| `mathInlineItemWysiwyg`, `mathBlockItemWysiwyg`, `mathInlineItemMarkup`, `mathBlockItemMarkup` | Import the corresponding `latex*` items from `/wysiwyg` or `/markup`. |
| Legacy `wMath*` and `mMath*` configs from the editor, or `wLatex*` and `mLatex*` from the LaTeX package | Add the items to a `ToolbarsPreset` as shown above. |
| `ActionName.mathInline`, `ActionName.mathBlock`, `ListName.math` | Use the keys assigned to your preset items. |
| `icons.functionInline`, `icons.functionBlock` | Import `Function`, `CurlyBracketsFunction` from `@gravity-ui/icons`. |
| `withLatex`, `useLatexRuntime` and their types | Use `YfmLatex` inside `MarkdownViewer` as shown above. |

Replace `/specs` with `/wysiwyg/specs` and `/configs` with the package root. If you use only one mode, import its toolbar items from `/markup` or `/wysiwyg`.

In custom translations, use the `latex-extension` keyset and replace the `math` prefix with `latex` (for example, `math_hint` becomes `latex_hint`).
