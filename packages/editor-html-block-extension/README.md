# HTML block editor extension

HTML blocks for [@gravity-ui/markdown-editor](https://github.com/gravity-ui/markdown-editor): editing of `::: html` blocks with an iframe preview in the visual editor and a toolbar button for both modes.

Requires React and React DOM 18 or 19, `@gravity-ui/markdown-editor@^16`, `@gravity-ui/uikit@^8.3.0`, `@diplodoc/html-extension@^3.0.1` and `@diplodoc/transform@^5.0.1`.

## Installation

```bash
npm install @gravity-ui/markdown-editor-html-block-extension @diplodoc/html-extension
```

## Usage

```ts
import {htmlBlockDefaultSanitizer} from '@diplodoc/html-extension';
import {useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {YfmHtmlBlock} from '@gravity-ui/markdown-editor-html-block-extension';

const editor = useMarkdownEditor({
  wysiwygConfig: {
    extensions: (builder) => builder.use(YfmHtmlBlock, {sanitize: htmlBlockDefaultSanitizer}),
  },
});
```

The Markdown plugin for the markup preview comes from `@diplodoc/html-extension`. The setup of the plugin, the iframe styles and the toolbar is described in [How to connect the HTML extension](https://gravity-ui.github.io/markdown-editor/extensions/html-block.html).

| Entry point                                                      | Exports                                                                                                                                                                                                 |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@gravity-ui/markdown-editor-html-block-extension`               | `YfmHtmlBlock`, `YfmHtmlBlockAction`, the Markdown command `insertYfmHtmlBlock`, the toolbar button `toolbarYfmHtmlBlockItem` for both modes, its view `yfmHtmlBlockItemView` and the sanitizer helpers |
| `@gravity-ui/markdown-editor-html-block-extension/wysiwyg`       | `YfmHtmlBlock`, `YfmHtmlBlockAction` and `toolbarYfmHtmlBlockItem` for the visual editor                                                                                                                |
| `@gravity-ui/markdown-editor-html-block-extension/wysiwyg/specs` | `YfmHtmlBlockSpecs`, `YfmHtmlBlockAttrs`, `YfmHtmlBlockConsts`, `yfmHtmlBlockNodeName`, `yfmHtmlBlockNodeType` and `defaultYfmHtmlBlockEntityId`                                                        |
| `@gravity-ui/markdown-editor-html-block-extension/markup`        | `insertYfmHtmlBlock` and `toolbarYfmHtmlBlockItem` for the Markdown editor                                                                                                                              |

`YfmHtmlBlockSpecs` adds only the schema, Markdown parsing and serialization.
`YfmHtmlBlock` also needs the editor's React renderer, which the standard presets include.

## Migration from `@gravity-ui/markdown-editor`

The editor commands and extensions keep their names. The preview uses the viewer extension.

| In `@gravity-ui/markdown-editor` 15                                                                                            | In this package                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `YfmHtmlBlock`, `YfmHtmlBlockOptions` from `/extensions/additional/YfmHtmlBlock`                                               | `YfmHtmlBlock`, `YfmHtmlBlockOptions` from `.` or `/wysiwyg`                                                                               |
| `YfmHtmlBlockAction` from `/extensions/additional/YfmHtmlBlock/const`                                                          | `YfmHtmlBlockAction` from `.` or `/wysiwyg`                                                                                                |
| `YfmHtmlBlockEntitySharedState` from `/extensions/additional/YfmHtmlBlock/types`                                               | `YfmHtmlBlockEntitySharedState` from `.` or `/wysiwyg`                                                                                     |
| `YfmHtmlBlockSpecs`, `YfmHtmlBlockSpecsOptions` and the constants from `/extensions/additional/YfmHtmlBlock/YfmHtmlBlockSpecs` | the same names from `/wysiwyg/specs`                                                                                                       |
| `getSanitizeYfmHtmlBlock`, `getYfmHtmlBlockOptions` from `/extensions/additional/YfmHtmlBlock/utils`                           | the same names from `.`                                                                                                                    |
| `MarkupCommands.insertYfmHtmlBlock`                                                                                            | `insertYfmHtmlBlock` from `.` or `/markup`                                                                                                 |
| `yfmHtmlBlockItemView` from `/toolbars`                                                                                        | `yfmHtmlBlockItemView` from `.`                                                                                                            |
| `yfmHtmlBlockItemWysiwyg`, `yfmHtmlBlockItemMarkup` from `/toolbars`                                                           | `toolbarYfmHtmlBlockItem` from `.`, `/wysiwyg` or `/markup`                                                                                |
| `wYfmHtmlBlockItemData`, `mYfmHtmlBlockButton`, `mYfmHtmlBlockItemData`                                                        | `toolbarYfmHtmlBlockItem` in a [toolbars preset](https://gravity-ui.github.io/markdown-editor/getting-started/toolbars-customization.html) |
| `ActionName.htmlBlock`, `ActionName.yfm_html_block`                                                                            | any string key of the preset item, for example `'htmlBlock'`                                                                               |
| `icons.html`, `HtmlBlockIcon`                                                                                                  | `FolderCode` from `@gravity-ui/icons`                                                                                                      |
| `withYfmHtmlBlock`, `getYfmHtmlBlockCssVariables` from `/view/hocs/withYfmHtml`                                                | `YfmHtmlBlock`, `toIframeCssVariables` from `@gravity-ui/markdown-viewer-yfm-html-extension`                                               |

Render the viewer's `YfmHtmlBlock` with the transform metadata in place of `useYfmHtmlBlockRuntime`. The viewer package exports `YfmHtmlBlockProps`, `YfmHtmlBlockRuntime` and `YfmHtmlRuntimeConfig` for component props, the runtime asset name and runtime settings. Omit `runtimeConfig` to use the default that replaced `DEFAULT_HTML_RUNTIME_CONFIG`. Import `TransformMeta` from `@gravity-ui/markdown-editor/view`.

The `html` key of the editor's `menubar` keyset is removed. The package registers its own keyset.
