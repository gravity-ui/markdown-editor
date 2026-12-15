# @gravity-ui/markdown-editor-yfm-page-constructor-extension

Page Constructor extension for [@gravity-ui/markdown-editor](https://github.com/gravity-ui/markdown-editor).

Use this extension to edit [Page Constructor](https://github.com/gravity-ui/page-constructor) blocks in WYSIWYG mode.

## Installation

```bash
npm install @gravity-ui/markdown-editor-yfm-page-constructor-extension
```

### Required peer dependencies

```bash
npm install @gravity-ui/markdown-editor@^16 @gravity-ui/uikit@^8.4.0 @gravity-ui/page-constructor@^9 @diplodoc/page-constructor-extension@^1.1.0 "react@^18 || ^19" "react-dom@^18 || ^19"
```

## Usage

### WYSIWYG extension

The package root and `/wysiwyg` both export the extension and its toolbar items.

```typescript
import {YfmPageConstructorExtension} from '@gravity-ui/markdown-editor-yfm-page-constructor-extension/wysiwyg';

builder.use(YfmPageConstructorExtension, {
    autoSave: {enabled: true, delay: 1000},
});
```

For parsing and serialization without the UI, import `YfmPageConstructorSpecsExtension` from `@gravity-ui/markdown-editor-yfm-page-constructor-extension/wysiwyg/specs`.

### Toolbar button

```typescript
import {wYfmPageConstructorItemData} from '@gravity-ui/markdown-editor-yfm-page-constructor-extension/wysiwyg';
```

### Split-mode preview

Transform Markdown with the Page Constructor CSR plugin. Inside the UIKit `ThemeProvider`, pass the resulting HTML and metadata to the viewer:

```tsx
import {MarkdownViewer, cnYFM} from '@gravity-ui/markdown-viewer';
import {YfmPageConstructor} from '@gravity-ui/markdown-viewer-yfm-page-constructor-extension';

<MarkdownViewer html={result.html} className={cnYFM()}>
    <YfmPageConstructor meta={result.meta} />
</MarkdownViewer>;
```

See the [viewer extension](../viewer-yfm-page-constructor-extension/README.md) for installation and plugin configuration.

## License

MIT
