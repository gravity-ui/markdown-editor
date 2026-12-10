# LaTeX editor extension

LaTeX formulas for [@gravity-ui/markdown-editor](https://github.com/gravity-ui/markdown-editor): inline `$…$` and block `$$…$$` formulas with KaTeX preview in the visual editor and toolbar buttons for both modes.

Requires React and React DOM 18 or 19. Requires `@gravity-ui/markdown-editor@^16`.

## Installation

```bash
npm install @gravity-ui/markdown-editor-latex-extension @diplodoc/latex-extension katex
```

## Usage

```ts
import {useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {LatexExtension} from '@gravity-ui/markdown-editor-latex-extension';

const editor = useMarkdownEditor({
  wysiwygConfig: {
    extensions: (builder) =>
      builder.use(LatexExtension, {
        loadRuntimeScript: () => {
          import('@diplodoc/latex-extension/runtime');
          import('@diplodoc/latex-extension/runtime/styles');
        },
      }),
  },
});
```

The Markdown plugin for the markup preview comes from `@diplodoc/latex-extension`. The setup of the plugin and the toolbar is described in [How to connect the LaTeX extension](https://gravity-ui.github.io/markdown-editor/extensions/latex-extension.html).

| Entry point                                           | Exports                                                                                                                          |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `@gravity-ui/markdown-editor-latex-extension`         | `LatexExtension`, `LatexNodeName`, `LatexNodeType` and the Markdown commands `wrapToLatexInline`, `wrapToLatexBlock`             |
| `@gravity-ui/markdown-editor-latex-extension/specs`   | `LatexSpecsExtension`, `LatexNodeName` and `LatexNodeType`                                                                       |
| `@gravity-ui/markdown-editor-latex-extension/configs` | the toolbar items `latexInlineItem*`, `latexBlockItem*`, `latexListItemView` and the legacy toolbar configs `mLatex*`, `wLatex*` |

`LatexSpecsExtension` adds only the schema, Markdown parsing and serialization.
`LatexExtension` also needs the editor's React renderer, which the standard presets include.

## Migration from `@gravity-ui/markdown-editor`

| In `@gravity-ui/markdown-editor` 15                                                            | In this package                                                                                                    |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `Math`, `MathOptions` from `/extensions/additional/Math`                                       | `LatexExtension`, `LatexExtensionOptions` from `.`                                                                 |
| `MathSpecs` from `/extensions/additional/Math/MathSpecs`                                       | `LatexSpecsExtension` from `/specs`                                                                                |
| `MathNode`, `mathIType`, `mathBType`                                                           | `LatexNodeName`, `LatexNodeType.Inline`, `LatexNodeType.Block`                                                     |
| `MarkupCommands.wrapToMathInline`, `MarkupCommands.wrapToMathBlock`                            | `wrapToLatexInline`, `wrapToLatexBlock` from `.`                                                                   |
| `mathInlineItemView`, `mathBlockItemView`, `mathListItemView` from `/toolbars`                 | `latexInlineItemView`, `latexBlockItemView`, `latexListItemView` from `/configs`                                   |
| `mathInlineItemWysiwyg`, `mathBlockItemWysiwyg`, `mathInlineItemMarkup`, `mathBlockItemMarkup` | `latexInlineItemWysiwyg`, `latexBlockItemWysiwyg`, `latexInlineItemMarkup`, `latexBlockItemMarkup` from `/configs` |
| `wMathInlineItemData`, `wMathBlockItemData`, `wMathListItem`, `wMathListConfig`                | `wLatexInlineItemData`, `wLatexBlockItemData`, `wLatexListItem`, `wLatexListConfig` from `/configs`                |
| `mMathInlineItemData`, `mMathBlockItemData`, `mMathListItem`, `mMathListConfig`                | `mLatexInlineItemData`, `mLatexBlockItemData`, `mLatexListItem`, `mLatexListConfig` from `/configs`                |
| `ActionName.mathInline`, `ActionName.mathBlock`, `ListName.math`                               | any string key of the preset item, for example `'mathInline'`                                                      |
| `icons.functionInline`, `icons.functionBlock`                                                  | `Function`, `CurlyBracketsFunction` from `@gravity-ui/icons`                                                       |

The static render HOC `withLatex`, the `useLatexRuntime` hook and their types are removed. For the preview, use `@gravity-ui/markdown-viewer-yfm-latex-extension`.

The `math`, `math_inline` and `math_block` keys of the editor's `menubar` keyset and the `hints` and `math-hint` keysets are removed. The package registers its own keyset.
