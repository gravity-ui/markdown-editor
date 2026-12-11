# @gravity-ui/markdown-editor-yfm-page-constructor-extension

Page Constructor extension for [@gravity-ui/markdown-editor](https://github.com/gravity-ui/markdown-editor).

Provides a WYSIWYG editing experience for [Page Constructor](https://github.com/gravity-ui/page-constructor) blocks inside the Markdown editor, as well as a preview HOC for split-mode rendering.

## Installation

```bash
npm install @gravity-ui/markdown-editor-yfm-page-constructor-extension
```

### Required peer dependencies

```bash
npm install @gravity-ui/markdown-editor@^16 @gravity-ui/uikit@^8.3.0 @gravity-ui/page-constructor@^9 @diplodoc/page-constructor-extension@^1.1.0 "react@^18 || ^19" "react-dom@^18 || ^19"
```

## Usage

### WYSIWYG extension

```typescript
import {YfmPageConstructorExtension} from '@gravity-ui/markdown-editor-yfm-page-constructor-extension';

builder.use(YfmPageConstructorExtension, {
    autoSave: {enabled: true, delay: 1000},
});
```

### Toolbar button

```typescript
import {wYfmPageConstructorItemData} from '@gravity-ui/markdown-editor-yfm-page-constructor-extension/configs';
```

### Split-mode preview HOC

```typescript
import {withYfmPageConstructor} from '@gravity-ui/markdown-editor-yfm-page-constructor-extension/view';

const PAGE_CONSTRUCTOR_RUNTIME = 'extension:page-constructor';

const Preview = withYfmPageConstructor({runtime: PAGE_CONSTRUCTOR_RUNTIME})(YfmStaticView);
```

## License

MIT
