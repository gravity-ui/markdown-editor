##### Extensions / Html block

## How to Connect the HTML Extension in the Editor

The HTML block extension is the `@gravity-ui/markdown-editor-html-block-extension` package. It contains the WYSIWYG extension, the toolbar button and the markup mode command. Starting with version 16, `@gravity-ui/markdown-editor` does not include the HTML block.

The package requires the following versions:

- `@gravity-ui/markdown-editor@^16`
- `@diplodoc/html-extension@^3.0.1`

## Usage

### 1. Install the Packages

First, ensure that you have all the necessary packages installed. You can use npm or yarn to add them to your project:

```bash
npm install @gravity-ui/markdown-editor@^16
npm install @gravity-ui/markdown-editor-html-block-extension @gravity-ui/markdown-viewer-yfm-html-extension
npm install @diplodoc/html-extension@^3.0.1
```

### 2. Integrate the Plugin in the Transformer

You will need to import and configure the transformers in your editor setup. Below is an example of how to do this:

```typescript
import {transform as transformHTML} from '@diplodoc/html-extension';

// Define the runtime marker constant
const HTML_RUNTIME = 'html-runtime';

// Configure the plugins in your transformer setup
const plugins: PluginWithParams[] = [
  // Add HTML transformer plugin
  transformHTML({bundle: false, runtimeJsPath: HTML_RUNTIME}),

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

`useConfig` passes theme styles to the iframe of the block:

```ts
import {useEffect, useState} from 'react';

import type {IHTMLIFrameElementConfig} from '@diplodoc/html-extension/runtime';
import {YfmHtmlBlock} from '@gravity-ui/markdown-editor-html-block-extension';
import {toIframeCssVariables} from '@gravity-ui/markdown-viewer-yfm-html-extension';
import {useThemeValue} from '@gravity-ui/uikit';

const variablesMapping = {
  colorBackground: '--g-color-base-background',
  colorTextPrimary: '--g-color-text-primary',
  colorTextSecondary: '--g-color-text-secondary',
  fontFamily: '--g-font-family-sans',
  fontSize: '--g-text-body-1-font-size',
};

export const useYfmHtmlBlockStyles = () => {
  const theme = useThemeValue();
  const [config, setConfig] = useState<IHTMLIFrameElementConfig | undefined>();

  useEffect(() => {
    const bodyStyles = window.getComputedStyle(document.body);

    const styles = Object.entries(variablesMapping).reduce(
      (acc, [key, cssVariable]) => {
        acc[key] = bodyStyles.getPropertyValue(cssVariable);
        return acc;
      },
      {} as Record<string, string>,
    );

    setConfig({styles: toIframeCssVariables(styles), classNames: [theme]});
  }, [theme]);

  return config;
};

// ...
builder.use(YfmHtmlBlock, {useConfig: useYfmHtmlBlockStyles});
```

### 5. Add Buttons to the Toolbar

Add the button to the [toolbars preset](./how-to-customize-toolbars.md) and pass the preset to `MarkdownEditorView` through the `toolbarsPreset` prop. The example puts the HTML block into the slash menu and extends the built-in `full` preset; the main toolbars come only from the preset, so extend the one matching your editor preset. `toolbarYfmHtmlBlockItem` works in both modes; `/wysiwyg` and `/markup` entry points export the same item for one mode:

```tsx
import type {ToolbarsPreset} from '@gravity-ui/markdown-editor';
import {ToolbarName as Toolbar, full} from '@gravity-ui/markdown-editor/toolbars';
import {toolbarYfmHtmlBlockItem} from '@gravity-ui/markdown-editor-html-block-extension';

const htmlBlock = 'htmlBlock';

const toolbarsPreset: ToolbarsPreset = {
  items: {
    ...full.items,
    [htmlBlock]: toolbarYfmHtmlBlockItem,
  },
  orders: {
    ...full.orders,
    [Toolbar.wysiwygSlash]: [[...full.orders[Toolbar.wysiwygSlash].flat(), htmlBlock]],
  },
};
```

### 6. Render the Markup Preview

Install the viewer:

```bash
npm install @gravity-ui/markdown-viewer
```

Pass the HTML and metadata from your transformer to the preview:

```tsx
import {MarkdownViewer} from '@gravity-ui/markdown-viewer';
import {YfmHtmlBlock} from '@gravity-ui/markdown-viewer-yfm-html-extension';

<MarkdownViewer html={result.html}>
  <YfmHtmlBlock meta={result.meta} runtime={HTML_RUNTIME} />
</MarkdownViewer>;
```

### 7. Migrate from `@gravity-ui/markdown-editor` 15

The entities keep their names, only the import path changes. The full table is in the [package README](https://github.com/gravity-ui/markdown-editor/tree/main/packages/editor-html-block-extension#migration-from-gravity-uimarkdown-editor).
