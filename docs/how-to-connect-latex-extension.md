##### Extensions / Latex extension

## How to Connect the Latex Extension in the Editor

The LaTeX extension is the `@gravity-ui/markdown-editor-latex-extension` package. It contains the WYSIWYG extension, the toolbar buttons and the markup mode commands. Starting with version 16, `@gravity-ui/markdown-editor` does not include LaTeX.

The package requires the following versions:

- `@gravity-ui/markdown-editor@^16`
- `@diplodoc/latex-extension@^3.0.0`

## Usage

### 1. Install the Packages

First, ensure that you have all the necessary packages installed. You can use npm or yarn to add them to your project:

```bash
npm install @gravity-ui/markdown-editor@^16
npm install @gravity-ui/markdown-editor-latex-extension
npm install @diplodoc/latex-extension@^3.0.0
```

### 2. Integrate the Plugin in the Transformer

You will need to import and configure the transformers in your editor setup. Below is an example of how to do this:

```typescript
import {transform as transformLatex} from '@diplodoc/latex-extension';

// Define the runtime marker constant
const LATEX_RUNTIME = 'latex-runtime';

// Configure the plugins in your transformer setup
const plugins: PluginWithParams[] = [
  // Add LaTeX transformer plugin
  transformLatex({bundle: false, runtime: LATEX_RUNTIME}),

  // Add other plugins as needed
];
```

### 3. Integrate into Editor

Ensure that these plugins are integrated into your editor's initialization or configuration file. Below is a simplified example to illustrate how you might set them up with a markdown editor:

```ts
const editor = new MarkdownEditor({
  // Editor configuration
  plugins,
  // Other configurations
});
```

### 4. Integrate the WYSiWYG Extension

```ts
import {LatexExtension} from '@gravity-ui/markdown-editor-latex-extension';

// ...
builder.use(LatexExtension, {
  loadRuntimeScript: () => {
    import('@diplodoc/latex-extension/runtime');
    // @ts-expect-error no types for styles
    import('@diplodoc/latex-extension/runtime/styles');
  },
});
```

### 5. Add Buttons to the Toolbar

Add the buttons to the [toolbars preset](./how-to-customize-toolbars.md) and pass the preset to `MarkdownEditorView` through the `toolbarsPreset` prop. The example puts both formulas into the slash menu and extends the built-in `full` preset; the main toolbars come only from the preset, so extend the one matching your editor preset:

```tsx
import type {ToolbarsPreset} from '@gravity-ui/markdown-editor';
import {ToolbarName as Toolbar, full} from '@gravity-ui/markdown-editor/toolbars';
import {
  latexBlockItemView,
  latexBlockItemWysiwyg,
  latexInlineItemView,
  latexInlineItemWysiwyg,
} from '@gravity-ui/markdown-editor-latex-extension/configs';

const mathInline = 'mathInline';
const mathBlock = 'mathBlock';

const toolbarsPreset: ToolbarsPreset = {
  items: {
    ...full.items,
    [mathInline]: {view: latexInlineItemView, wysiwyg: latexInlineItemWysiwyg},
    [mathBlock]: {view: latexBlockItemView, wysiwyg: latexBlockItemWysiwyg},
  },
  orders: {
    ...full.orders,
    [Toolbar.wysiwygSlash]: [[...full.orders[Toolbar.wysiwygSlash].flat(), mathInline, mathBlock]],
  },
};
```

### 6. Migrate from `@gravity-ui/markdown-editor` 15

The entities moved to the package under `Latex` names. The full table is in the [package README](https://github.com/gravity-ui/markdown-editor/tree/main/packages/latex-extension#migration-from-gravity-uimarkdown-editor).
