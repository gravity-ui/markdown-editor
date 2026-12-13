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

```typescript
import {YfmPageConstructorExtension} from '@gravity-ui/markdown-editor-yfm-page-constructor-extension';

builder.use(YfmPageConstructorExtension, {
    autoSave: {enabled: true, delay: 1000},
});
```

### Language in v16

The preview uses the UIKit language, then its fallback, then English. It supports English and Russian. Transformation is off by default. To enable it, set `transformerOptions` with a required `lang` such as `{lang: 'ru'}`. This language overrides UIKit for the preview and transformer. Some labels, such as the DataLens frame title, still use the application language.

### Toolbar button

```typescript
import {wYfmPageConstructorItemData} from '@gravity-ui/markdown-editor-yfm-page-constructor-extension/configs';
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
