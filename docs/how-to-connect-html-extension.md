##### Extensions / Html block

## How to Connect the HTML Extension in the Editor

Install the HTML block extension alongside editor 16 to edit `::: html` blocks.

```bash
npm install @gravity-ui/markdown-editor@^16 @gravity-ui/markdown-editor-yfm-html-block-extension @diplodoc/html-extension@^3.0.1 @diplodoc/transform@^5.0.1
```

## Editor and toolbar

Register `YfmHtmlBlock` in the WYSIWYG editor. The standard editor presets provide the React renderer for its node view. This example adds the HTML button to the WYSIWYG slash menu and the markup toolbar of the [full toolbar preset](./how-to-customize-toolbars.md).

```tsx
import {htmlBlockDefaultSanitizer} from '@diplodoc/html-extension';
import {MarkdownEditorView, type ToolbarsPreset, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {ToolbarName as Toolbar, full} from '@gravity-ui/markdown-editor/toolbars';
import {YfmHtmlBlock, toolbarYfmHtmlBlockItem} from '@gravity-ui/markdown-editor-yfm-html-block-extension';

const toolbarsPreset: ToolbarsPreset = {
  items: {...full.items, htmlBlock: toolbarYfmHtmlBlockItem},
  orders: {
    ...full.orders,
    [Toolbar.wysiwygSlash]: [...full.orders[Toolbar.wysiwygSlash], ['htmlBlock']],
    [Toolbar.markupMain]: [...full.orders[Toolbar.markupMain], ['htmlBlock']],
  },
};

export function Editor() {
  const editor = useMarkdownEditor({
    preset: 'full',
    wysiwygConfig: {
      extensions: (builder) => builder.use(YfmHtmlBlock, {sanitize: htmlBlockDefaultSanitizer}),
    },
  });
  return <MarkdownEditorView editor={editor} toolbarsPreset={toolbarsPreset} stickyToolbar={false} />;
}
```

For parsing and serialization without the editor UI, register `YfmHtmlBlockSpecs` from `@gravity-ui/markdown-editor-yfm-html-block-extension/wysiwyg/specs` alongside your base schema.

## Markdown preview

Install the viewer packages for your [markup preview](./how-to-add-preview.md).

```bash
npm install @gravity-ui/markdown-viewer @gravity-ui/markdown-viewer-yfm-html-extension
```

Register the HTML plugin with Transform 5. The iframe sandbox allows the viewer runtime to read the iframe document for resizing and anchor navigation.

```tsx
import {useMemo} from 'react';
import {transform as htmlBlock} from '@diplodoc/html-extension';
import transform from '@diplodoc/transform/browser';
import {MarkdownViewer} from '@gravity-ui/markdown-viewer';
import {YfmHtmlBlock} from '@gravity-ui/markdown-viewer-yfm-html-extension';
import '@diplodoc/transform/styles';

export function Preview({source}: {source: string}) {
  const {result} = useMemo(() => transform(source, {
    pluginConfiguration: {
      plugins: [{id: 'html', plugin: htmlBlock({bundle: false, sandbox: 'allow-same-origin'})}],
    },
  }), [source]);

  return (
    <MarkdownViewer html={result.html}>
      <YfmHtmlBlock meta={result.meta} />
    </MarkdownViewer>
  );
}
```

To customize iframe styles in the preview, pass `config` to the viewer's `YfmHtmlBlock`. See [iframe styles](https://github.com/gravity-ui/markdown-editor/tree/main/packages/viewer-yfm-html-extension#iframe-styles).

## Migration from editor 15

The replacement paths below are relative to `@gravity-ui/markdown-editor-yfm-html-block-extension`.

| Previous editor API | Replacement |
| --- | --- |
| `YfmHtmlBlock`, `YfmHtmlBlockOptions`, `YfmHtmlBlockAction`, `YfmHtmlBlockEntitySharedState` from `/extensions/additional/YfmHtmlBlock` and its modules | Import the same names from `/wysiwyg`. |
| `WYfmHtmlBlockNodeView`, `addYfmHtmlBlock` from the extension's node view and actions modules | These implementations are internal. Register `YfmHtmlBlock` to install the node view and call `editor.actions.createYfmHtmlBlock.run()` to insert a block. |
| `YfmHtmlBlockSpecs`, `YfmHtmlBlockSpecsOptions`, node and attribute constants | Import from `/wysiwyg/specs`. |
| `getSanitizeYfmHtmlBlock`, `getYfmHtmlBlockOptions`, `GetSanitizeYfmHtmlBlockArgs` | Pass `htmlBlockDefaultSanitizer` from `@diplodoc/html-extension` as the extension’s `sanitize` option. For a custom policy, pass your own sanitizer function. |
| `MarkupCommands.insertYfmHtmlBlock` | Import `insertYfmHtmlBlock` from `/markup`. |
| `yfmHtmlBlockItemView`, `yfmHtmlBlockItemWysiwyg`, `yfmHtmlBlockItemMarkup` from `/toolbars` | Import the same names from the package root. The mode-specific handlers are also available from `/wysiwyg` and `/markup`, respectively. |
| Legacy configs `wYfmHtmlBlockItemData`, `mYfmHtmlBlockButton`, `mYfmHtmlBlockItemData` | Add `toolbarYfmHtmlBlockItem` to a toolbar preset as shown above. |
| `ActionName.htmlBlock`, `ActionName.yfm_html_block` | Use the key assigned to the toolbar item, such as `'htmlBlock'`. |
| `icons.html`, `HtmlBlockIcon` | Import `FolderCode` from `@gravity-ui/icons`. |

For custom translations, move the `menubar` key `html` to `insert` in the `html-block-extension` keyset. The node view labels `actions`, `cancel`, `close`, `edit`, `preview`, `remove` and `save` use the same keys in `html-block-extension` as they did in `common`.

For custom editor styles, replace the outer `.yfm-html-block-container` selector with `.g-md-yfm-html-block-nodeview`, the inner `.g-md-yfm-html-block` with `.g-md-yfm-html-block-nodeview__body` and its editing modifier with `.g-md-yfm-html-block-nodeview__body_editing`. Child elements now use the `.g-md-yfm-html-block-nodeview__` prefix.

For static previews, replace `withYfmHtmlBlock` and `useYfmHtmlBlockRuntime` with the viewer component shown above. Pass the former `yfmHtmlBlockConfig` and `htmlRuntimeConfig` props as `config` and `runtimeConfig`. If you set a custom runtime asset name, pass it as `runtime`. Omit `runtimeConfig` to use the default that replaces `DEFAULT_HTML_RUNTIME_CONFIG`.

Import `toIframeCssVariables` in place of `getYfmHtmlBlockCssVariables` from `@gravity-ui/markdown-viewer-yfm-html-extension`. The viewer extension also exports `YfmHtmlBlockProps`, `YfmHtmlBlockRuntime` and `YfmHtmlRuntimeConfig`. Import `TransformMeta` from `@gravity-ui/markdown-editor/view`.
