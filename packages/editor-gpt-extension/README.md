# GPT editor extension

GPT dialog for [@gravity-ui/markdown-editor](https://github.com/gravity-ui/markdown-editor) in both editor modes, with a toolbar button.

Requires React and React DOM 18 or 19. Supports `@gravity-ui/markdown-editor` 15.52.0 and higher. Starting with version 16, the editor does not include GPT, and this package provides it.

## Installation

```bash
npm install @gravity-ui/markdown-editor-gpt-extension
```

## Usage

```ts
import {useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {gptExtension, mGptExtension} from '@gravity-ui/markdown-editor-gpt-extension';

const editor = useMarkdownEditor({
  markupConfig: {extensions: mGptExtension(gptWidgetProps)},
  wysiwygConfig: {extensions: (builder) => builder.use(gptExtension, gptWidgetProps)},
});
```

`gptWidgetProps`, the request callbacks and the toolbar setup are described in [How to connect GPT extensions](https://github.com/gravity-ui/markdown-editor/blob/main/docs/how-to-connect-gpt-extensions.md).

## Migration from `@gravity-ui/markdown-editor`

`gptExtension`, `mGptExtension`, `toolbarGptItem` and the GPT options come from this package. The editor supplies the renderer and language configuration.
