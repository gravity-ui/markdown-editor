##### Getting started / Migration to v16

# Migration to v16

[English](./migration-to-v16.md) | [Русский](./migration-to-v16-ru.md)

## Overview

This guide covers the breaking changes from `@gravity-ui/markdown-editor` v15 to v16. If you use `useMarkdownEditor` and `MarkdownEditorView` with the built-in presets, keep both imports at the package root. Start with the dependencies and UIKit settings, then check how your documents look after saving.

Static previews and six editor extensions now have their own packages. Install only the ones you use. If you maintain a custom extension, also check the new entry points and the changes to `ExtensionBuilder`.

## Quick checklist

1. Upgrade React and React DOM to 18 or 19, see [React 18 minimum](#react-18-minimum).
2. [Install the editor dependencies](#dependencies) and update the application that renders saved Markdown.
3. Find the imports, props and styles that moved or were removed. Replace `src` with the path to your application source.

   ```bash
   # Imports from the package root and old entry points
   grep -rnE "['\"]@gravity-ui/markdown-editor['\"]" src
   grep -rnE '@gravity-ui/markdown-editor(/(core|extensions|specs|view|i18n|markdown-it|_)|-(latex|page-constructor)-extension)' src
   grep -rnE '@gravity-ui/markdown-editor/(pm|cm)/[^ ]+\.js|MarkupCommands|MarkupHelpers' src
   # Language, mobile mode and logging
   grep -rnE 'configure|Lang\.|registerKeyset|mobile[[:space:]]*:|Logger2|globalLogger|MdEditorLogger|setLogger|MarkdownEditorError' src
   # Viewer and extensions
   grep -rnE 'YfmStaticView|withCodeBlockActions|useFilesGallery|useYfmShowElemWithId|withYfmHtmlBlock|withYfmPageConstructor|withLatex|withMermaid' src
   grep -rnE 'gptExtension|mGptExtension|Mermaid|QuoteLink|FoldingHeading|YfmHtmlBlock|MathSpecs|wrapToMath|[mw]Latex' src
   # Settings, toolbars and events
   grep -rnE 'settingsVisible|ToolbarConfig|HiddenActionsConfig|selectionContext|commandMenu|[wm][A-Z][a-zA-Z]+(ItemData|Config|Button)' src
   grep -rnE '[WM]Toolbar|Toolbar(Item|Provider|Button|ListButton|Display|DataType|TooltipDelay|BaseProps|ReactNode)|s-button|list-b|b-popup|r-component|r-node|noRerenderOnUpdate|renderPopup|eventBus' src
   grep -rnE 'ActionName|ListName\.math|toolbar-action|code_inline|code_block|horizontalrule|yfm_(cut|note)|math_(inline|block)' src
   # Markdown, styles and custom extensions
   grep -rnE 'disableMarkdownAttrs|disableAttrs|newCellAlignSyntax|cellBackground|multiline|[Ll]ineNumbers|lineWrapping|idPrefix' src
   grep -rnE 'data-cell-align|cell-align-|g-md-(checkbox|toolbar-group__)|g-menu__group-label|g-list__empty-placeholder' src
   grep -rnE 'insertImages|imageToMarkdown|ImageToMarkdownParams|renderExtra|\.(addNode|addMark)\(|builder\.build\(|override(MarkdownTokenParser|NodeSerializer)Spec|Extension(Node|Mark)?Spec|newCreated|serializeForClipboard' src
   ```

4. Run your type checker and review custom CSS and tests, including the changes in [Everything else](#everything-else). Open a document with [images and YFM tables](#markdown-and-yfm) in WYSIWYG, switch to Markup and check the result with your production renderer.

## React 18 minimum

Before installing v16, upgrade React and React DOM to matching versions of 18 or 19. Update `@types/react` and `@types/react-dom` if you use them. React 16 and 17 are no longer supported.

## Dependencies

Transform 5.0.1 requires Node.js 24 or later. If you use npm, upgrade to 11.5.1 or later. If you are moving from UIKit 7, follow the [UIKit 8 migration guide](https://github.com/gravity-ui/uikit/blob/main/docs/migration-to-v8.md) as well.

Install the required peers alongside the editor. This command assumes you already have React and React DOM.

```bash
npm install @gravity-ui/markdown-editor@^16 \
  @gravity-ui/uikit@^8.4.0 @gravity-ui/components@^5.1.0 \
  @hello-pangea/dnd@^18.0.1 @tanstack/react-virtual@^3.13.12 \
  react-virtualized-auto-sizer@^1.0.26 react-window@^1.8.11 \
  markdown-it@^15.0.3 @diplodoc/transform@^5.0.1 \
  @diplodoc/color-extension@^2.0.0 @diplodoc/notes-extension@^1.0.0 \
  @diplodoc/cut-extension@^2.0.1 @diplodoc/file-extension@^1.0.1 \
  @diplodoc/tabs-extension@^4.0.0
```

`@diplodoc/color-extension` and `@diplodoc/notes-extension` are now required. Keep `highlight.js` and `lowlight` if you use syntax highlighting. Only LaTeX needs `katex`. Check the [editor manifest](https://github.com/gravity-ui/markdown-editor/blob/main/packages/editor/package.json) if your application pins ProseMirror or CodeMirror versions.

## Editor language and `configure`

The editor uses the UIKit application language for commands, toolbar labels and slash menu search. Remove the editor's `Lang`, `configure` and `/i18n` imports. Configure UIKit before rendering the application.

```diff
- import {configure, Lang} from '@gravity-ui/markdown-editor';
- configure({lang: Lang.Ru});
+ import {configure} from '@gravity-ui/uikit';
+ configure({lang: 'ru', fallbackLang: 'en'});
```

Let `Provider` inherit the language or pass the same `lang` and `fallbackLang` to both APIs. A nested provider can change translations in React components, but commands still use the application language.

For custom dictionaries, replace `registerKeyset` with `addComponentKeysets`. Swap the arguments and prefix the keyset name with `NAMESPACE`.

```diff
- import {registerKeyset} from '@gravity-ui/markdown-editor/i18n';
+ import {addComponentKeysets} from '@gravity-ui/uikit/i18n';
+ import {NAMESPACE} from '@gravity-ui/markdown-editor/common';

  const en = {insert: 'Insert'};
  const ru = {insert: 'Вставить'};
- const i18n = registerKeyset('my-extension', {en, ru});
+ const i18n = addComponentKeysets({en, ru}, NAMESPACE + 'my-extension');
```

## Mobile mode

Remove `mobile` from `useMarkdownEditor` and `wysiwygConfig.extensionOptions`. Put the UIKit provider above the component that calls the hook, so both the hook and the view see the same value.

```tsx
import {Provider} from '@gravity-ui/uikit';
import {MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';

export function App({isMobile}: {isMobile: boolean}) {
  return (
    <Provider mobile={isMobile}>
      <Editor />
    </Provider>
  );
}

function Editor() {
  const editor = useMarkdownEditor({});
  return <MarkdownEditorView editor={editor} stickyToolbar />;
}
```

On mobile the toolbar scrolls horizontally and hides hints and previews, except for hints on disabled commands. The toolbar follows changes to `mobile` immediately. The editor picks its extensions at creation time. For example, an editor created on mobile has no selection toolbar or slash menu. Custom extensions can read `mobile` from the second argument of `wysiwygConfig.extensions`.

## New entry points

Keep the React hook, view, provider and their public types at the package root. For a single mode, import directly from its entry point to avoid loading the other engine and its styles.

```diff
- import {useMarkdownEditor, MarkupCommands, MarkupHelpers, isMac} from '@gravity-ui/markdown-editor';
- import {type Extension} from '@gravity-ui/markdown-editor/core';
+ import {useMarkdownEditor} from '@gravity-ui/markdown-editor';
+ import * as MarkupCommands from '@gravity-ui/markdown-editor/markup/commands';
+ import * as MarkupHelpers from '@gravity-ui/markdown-editor/markup/utils';
+ import {isMac} from '@gravity-ui/markdown-editor/common/utils';
+ import type {Extension} from '@gravity-ui/markdown-editor/wysiwyg/core';
```

Paths in the table are relative to `@gravity-ui/markdown-editor`. The `/extensions/*` wildcard is gone. Replace deep imports with public exports. You can still import `ToolbarsPreset` from the package root.

| v15                                                                                | v16                                                       |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `WysiwygEditor`, `WysiwygEditorOptions`                                            | `/wysiwyg`                                                |
| `/core`, `Extension`, `ActionStorage`                                              | `/wysiwyg/core`                                           |
| `/extensions`, `ReactRendererExtension`, `getReactRendererFromState`               | `/wysiwyg/extensions`                                     |
| `/specs`, `BaseSchemaSpecs`                                                        | `/wysiwyg/extensions/specs`                               |
| `nodeTypeFactory`, `findMark`, `isTextSelection`, `createTableAdapter`             | `/wysiwyg/utils`                                          |
| `ReactNodeView`, `useNodeEditing`, `TooltipSelectPlugin`                           | `/wysiwyg/react-utils`                                    |
| `Editor` and `CodeEditor` from `/_/markup/editor.js`                               | `MarkupEditor` and `type CodeEditor` from `/markup`       |
| `MarkupCommands`                                                                   | `/markup/commands`                                        |
| `MarkupHelpers`, `DirectiveSyntaxFacet`, `ReactRendererFacet`                      | `/markup/utils`                                           |
| `CommonEditor`, `ContentHandler`, `MarkdownEditorError`, `MarkdownEditorErrorCode` | `/common`                                                 |
| `cn`, `isMac`, `getImageDimensions`, `EventEmitter`                                | `/common/utils`                                           |
| `ReactRenderer`, `ReactRenderStorage`, `ReactRendererComponent`, `useDebounce`     | `/common/react-utils`                                     |
| `Toolbar`, `FlexToolbar`, `ToolbarDataType`                                        | `/common/toolbar`                                         |
| `ToolbarItem`, `ToolbarItemView`, `ToolbarItemWysiwyg`, `ToolbarItemMarkup`        | `/toolbars`                                               |
| `WToolbar*` (e.g. `WToolbarData`)                                                  | `/wysiwyg/toolbars`                                       |
| `MToolbar*` (e.g. `MToolbarData`)                                                  | `/markup/toolbars`                                        |
| `Form`, `FormRow`, `NumberInput`, `ButtonAttach`                                   | `/common/forms`                                           |
| `/markdown-it/emoji`, `/markdown-it/ins`, `/markdown-it/mark`, `/markdown-it/sub`  | `/md-it/emoji`, `/md-it/ins`, `/md-it/mark`, `/md-it/sub` |

```diff
- import {Editor, type CodeEditor} from '@gravity-ui/markdown-editor/_/markup/editor.js';
+ import {MarkupEditor as Editor, type CodeEditor} from '@gravity-ui/markdown-editor/markup';
```

Drop the file extension under `/pm/*`, `/cm/*` and `/md-it/*`. Keep it under `/styles/*` and `/_/*`. Internal `/_/*` files have moved by mode and can change in minor releases.

```diff
- import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
- import color from '@gravity-ui/markdown-editor/markdown-it/color';
+ import {Plugin} from '@gravity-ui/markdown-editor/pm/state';
+ import {colorPlugin as color} from '@diplodoc/color-extension';
```

## Static previews

`YfmStaticView`, `/view` and `/view/*` have been removed. Install `@gravity-ui/markdown-viewer@^1` for read-only HTML. Keep `MarkdownEditorView` for editing.

If you use Viewer 0.1, upgrade the viewer and its YFM extensions to 1.x. Also update the peer dependencies listed under [Diplodoc blocks](#diplodoc-blocks).

```diff
- import {YfmStaticView} from '@gravity-ui/markdown-editor/view';
+ import {MarkdownViewer, cnYFM} from '@gravity-ui/markdown-viewer';
+ import '@diplodoc/transform/styles';

- <YfmStaticView html={html} noListReset className={className} />
+ <MarkdownViewer html={html} className={cnYFM({'no-list-reset': true}, className)} />
```

Pass `mods` as the first argument of `cnYFM`. Map `linksVisited` to `'links-visited'`. Replace `YfmStaticViewProps` and `YfmMods` with `MarkdownViewerProps` and `YFMMods`. The viewer expects prepared HTML. **Sanitize untrusted HTML before passing it to `html`.** See the [Markup preview example](./how-to-add-preview.md) for a browser transform.

Render extensions as children of `MarkdownViewer`. Import the following components from `@gravity-ui/markdown-viewer/extensions`. This entry needs `@hello-pangea/dnd` and `@tanstack/react-virtual` alongside UIKit.

| v15                    | Viewer 1.x                                                                                                                                               |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `withCodeBlockActions` | `<YfmCodeBlockActions lineWrappingButton={false} />` keeps the old default. Omit the prop to show both buttons.                                          |
| `useFilesGallery`      | Place `<FilesGallery />` inside `MarkdownViewer` and wrap the viewer in `GalleryProvider` from `@gravity-ui/components`. See the callback changes below. |
| `useYfmShowElemWithId` | `<RevealYfmElement id={id} />` opens parent containers. For a named anchor without an ID, pass `selector` instead. To scroll, use `onReveal`.            |

### Files gallery

Remove the `openFilesGallery` call from your click handler. `FilesGallery` handles clicks itself. The copy and download callbacks now receive a single `FilesGallerySource` object instead of three arguments.

```diff
- const {openFilesGallery} = useFilesGallery(customFiles, {copyUrl, download});
+ <FilesGallery
+   additionalItems={customFiles}
+   getCopyUrl={({url, type, element}) => copyUrl(url, type, element)}
+   getDownloadUrl={({url, type, element}) => download(url, type, element)}
+ />
```

Replace `UseFilesGalleryOptions` with `FilesGalleryProps` from `@gravity-ui/markdown-viewer/extensions`. Use `GalleryItemProps[]` from `@gravity-ui/components` for `additionalItems`. An item in `additionalItems` and an image in the HTML with the same URL now appear separately.

- Replace `overrideItemProps(url, type, element, currentProps)` with `transformItem(item, source)`. Return the complete item or `null` to exclude it.
- In `resolveCustomItem(source)`, read `source.name` and `source.mimeType` instead of `linkObj.name` and `linkObj.mimetype`.
- To show a notification after a link is copied, pass `onLinkCopied`.

### Diplodoc blocks

Replace the wrappers and runtime hooks with the components below. Pass `html` to `MarkdownViewer` and `meta` from the same Transform result to the extension.

| v15                                          | Viewer 1.x           | Package                                                                                                                                                                | Additional peer dependencies                                                         |
| -------------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `withYfmHtmlBlock`, `useYfmHtmlBlockRuntime` | `YfmHtmlBlock`       | [`@gravity-ui/markdown-viewer-yfm-html-extension`](https://github.com/gravity-ui/markdown-editor/tree/main/packages/viewer-yfm-html-extension)                         | `@diplodoc/html-extension@^3.0.1`                                                    |
| `withLatex`, `useLatexRuntime`               | `YfmLatex`           | [`@gravity-ui/markdown-viewer-yfm-latex-extension`](https://github.com/gravity-ui/markdown-editor/tree/main/packages/viewer-yfm-latex-extension)                       | `@diplodoc/latex-extension@^3.0.0`                                                   |
| `withMermaid`, `useMermaidRuntime`           | `YfmMermaid`         | [`@gravity-ui/markdown-viewer-yfm-mermaid-extension`](https://github.com/gravity-ui/markdown-editor/tree/main/packages/viewer-yfm-mermaid-extension)                   | `@diplodoc/mermaid-extension@^3.0.0`                                                 |
| `withYfmPageConstructor`                     | `YfmPageConstructor` | [`@gravity-ui/markdown-viewer-yfm-page-constructor-extension`](https://github.com/gravity-ui/markdown-editor/tree/main/packages/viewer-yfm-page-constructor-extension) | `@diplodoc/page-constructor-extension@^1.1.0`, `@gravity-ui/page-constructor@^9.0.0` |

Omit `runtime` if you use the default file names. For custom names, move `runtime` from the wrapper to the component. The script name must match an entry in `meta.script` or the script will not load.

- In `YfmHtmlBlock`, rename `yfmHtmlBlockConfig` to `config` and `htmlRuntimeConfig` to `runtimeConfig`.
- In `YfmLatex`, pass `{script, style}` as `runtime` if the files have different custom names. The stylesheet name must match an entry in `meta.style`.
- In `YfmMermaid`, pass `mermaidConfig.theme` as `theme`. Remove `startOnLoad` and pass the other settings as `options`. The viewer always sets `startOnLoad` to `false`.
- In `YfmPageConstructor`, replace `pcConfig.theme` with the `theme` prop. Use `Theme.Light` or `Theme.Dark` from `@gravity-ui/page-constructor`. Omit `theme` to follow UIKit.

See the [viewer guide](https://github.com/gravity-ui/markdown-editor/blob/main/packages/viewer/README.md) for custom effects and React slots.

## Editor extensions

Install each extension you use and its peer dependencies. Register the WYSIWYG extension in `wysiwygConfig.extensions`. Add its buttons to `toolbarsPreset` separately, even if you use `full`. Follow the links for the old and new names, options and registration order.

| v15                                                                                      | Editor package                                              | What to change                                                                                                                       |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [GPT](./how-to-connect-gpt-extensions.md)                                                | `@gravity-ui/markdown-editor-gpt-extension`                 | Register `gptExtension` for WYSIWYG and `mGptExtension(options)` in `markupConfig.extensions`. Add `toolbarGptItem`.                 |
| [Mermaid](./how-to-connect-mermaid-extension.md#migration-from-editor-15)                | `@gravity-ui/markdown-editor-yfm-mermaid-extension`         | `Mermaid`, `toolbarMermaidItem`                                                                                                      |
| [QuoteLink](./how-to-connect-quote-link-extension.md#migration-from-editor-15)           | `@gravity-ui/markdown-editor-yfm-quote-link-extension`      | `QuoteLink`, `toolbarQuoteLinkItem`                                                                                                  |
| [FoldingHeading](./how-to-connect-folding-heading-extension.md#migration-from-editor-15) | `@gravity-ui/markdown-editor-yfm-folding-heading-extension` | Register `YfmHeadingSpecs` before `FoldingHeadingSpecs`. Restore `toolbarFoldingHeadingItem` in the selection toolbar.               |
| [Math](./how-to-connect-latex-extension.md#migration-from-editor-15)                     | `@gravity-ui/markdown-editor-yfm-latex-extension`           | `Math` → `LatexExtension`, `MathSpecs` → `LatexSpecsExtension`, `addMathInline` → `addLatexInline`, `toMathBlock` → `toLatexBlock`   |
| [YfmHtmlBlock](./how-to-connect-html-extension.md#migration-from-editor-15)              | `@gravity-ui/markdown-editor-yfm-html-block-extension`      | Pass `htmlBlockDefaultSanitizer` from `@diplodoc/html-extension` or your own sanitizer as `sanitize`. Add `toolbarYfmHtmlBlockItem`. |

If you use Banner, update `@gravity-ui/markdown-editor-banner-extension` to a version that supports editor 16 and `@gravity-ui/markdown-plugin-banner` to one that supports `markdown-it` 15. The package names stay the same.

For example, move both Mermaid imports out of the editor.

```diff
- import {Mermaid} from '@gravity-ui/markdown-editor/extensions/additional/Mermaid/index.js';
- import {MarkupCommands} from '@gravity-ui/markdown-editor';
- const insert = MarkupCommands.insertMermaidDiagram;
+ import {Mermaid} from '@gravity-ui/markdown-editor-yfm-mermaid-extension/wysiwyg';
+ import {insertMermaidDiagram as insert} from '@gravity-ui/markdown-editor-yfm-mermaid-extension/markup';
```

## LaTeX and Page Constructor packages

If you already installed the standalone LaTeX or [Page Constructor](https://github.com/gravity-ui/markdown-editor/tree/main/packages/editor-yfm-page-constructor-extension) package, rename it in your dependencies and imports. Both packages dropped `/configs` and `/specs`. Import specs from `/wysiwyg/specs`. Page Constructor needs `@gravity-ui/page-constructor@^9` and `@diplodoc/page-constructor-extension@^1.1.0`.

```diff
- @gravity-ui/markdown-editor-latex-extension
+ @gravity-ui/markdown-editor-yfm-latex-extension
- @gravity-ui/markdown-editor-page-constructor-extension
+ @gravity-ui/markdown-editor-yfm-page-constructor-extension
```

The Page Constructor editor package no longer exports `/view`. For previews, install `@gravity-ui/markdown-viewer-yfm-page-constructor-extension`. Render `YfmPageConstructor` inside `MarkdownViewer`. See [Diplodoc blocks](#diplodoc-blocks).

```diff
- import {withYfmPageConstructor} from '@gravity-ui/markdown-editor-page-constructor-extension/view';
+ import {YfmPageConstructor} from '@gravity-ui/markdown-viewer-yfm-page-constructor-extension';
```

Import the new types from the same viewer package. Replace `WithYfmPageConstructorProps` with `YfmPageConstructorProps` and `PluginRuntime` with `YfmPageConstructorRuntime`.

Import Page Constructor toolbar items from the package root. In LaTeX, `latex*ItemView`, `latex*ItemWysiwyg` and `latex*ItemMarkup` moved to the root. The old `wLatex*` and `mLatex*` configs were removed. Combine the items in a [LaTeX toolbar preset](./how-to-connect-latex-extension.md).

## The `settingsVisible` prop on MarkdownEditorView

Rename `settingsVisible` to `settings` on `MarkdownEditorView`. Keep the same boolean or array of setting items. Settings are still visible by default.

```diff
- <MarkdownEditorView editor={editor} stickyToolbar settingsVisible={false} />
+ <MarkdownEditorView editor={editor} stickyToolbar settings={false} />
```

## Toolbar presets

Remove the `wysiwygToolbarConfigs` and `markupToolbarConfigs` imports from the editor root. Use one `ToolbarsPreset` for both modes.

If you use the built-in toolbars without changes, omit `toolbarsPreset`. Otherwise start with the matching preset from `@gravity-ui/markdown-editor/toolbars` (`zero`, `commonmark`, `defaultPreset`, `yfm` or `full`). The editor's `preset` still selects extensions. `toolbarsPreset` controls only the buttons and their order.

The editor root also dropped individual exports for legacy buttons, groups and configs in both modes, including `wBoldItemData`, `mBoldItemData` and `wHistoryGroupConfig`. One preset item covers both modes. Use an array of IDs in `orders` for a group.

```diff
- import {wBoldItemData, mBoldItemData, wHistoryGroupConfig} from '@gravity-ui/markdown-editor';
+ import {ActionName, full} from '@gravity-ui/markdown-editor/toolbars';
+ const bold = full.items[ActionName.bold];
+ const historyGroup = [ActionName.undo, ActionName.redo];
```

Move each button definition to `items[id]`. Put the shared appearance in `view` and the handlers in `wysiwyg` and `markup`. Replace arrays of button objects with groups of IDs in `orders`. The last two options in the table used to be under `wysiwygConfig.extensionOptions`.

| v15                          | `toolbarsPreset.orders` |
| ---------------------------- | ----------------------- |
| `wysiwygToolbarConfig`       | `wysiwygMain`           |
| `markupToolbarConfig`        | `markupMain`            |
| `wysiwygHiddenActionsConfig` | `wysiwygHidden`         |
| `markupHiddenActionsConfig`  | `markupHidden`          |
| `selectionContext.config`    | `wysiwygSelection`      |
| `commandMenu.actions`        | `wysiwygSlash`          |

This example keeps the main toolbars, shows only bold and italic on selection and hides the slash menu. Omit a contextual order to inherit the editor preset. Keep positioning options in `extensionOptions`.

```tsx
import {
  MarkdownEditorView,
  useMarkdownEditor,
  type ToolbarsPreset,
} from '@gravity-ui/markdown-editor';
import {ActionName, ToolbarName, full} from '@gravity-ui/markdown-editor/toolbars';

const toolbarsPreset: ToolbarsPreset = {
  items: full.items,
  orders: {
    ...full.orders,
    [ToolbarName.wysiwygSelection]: [[ActionName.bold, ActionName.italic]],
    [ToolbarName.wysiwygSlash]: [],
  },
};

export function Editor() {
  const editor = useMarkdownEditor({preset: 'full'});
  return <MarkdownEditorView editor={editor} stickyToolbar toolbarsPreset={toolbarsPreset} />;
}
```

For one mode, use `wysiwygToolbarsPresets` from `/wysiwyg/toolbars` or `markupToolbarsPresets` from `/markup/toolbars`. See [toolbar customization](./how-to-customize-toolbars.md) for custom items.

## Action names and events

Update `ActionName` references, keys in `items`, IDs in `orders` and filters for `toolbar-action` events. These are toolbar IDs. Keep ProseMirror node names such as `code_block` unchanged.

| v15                                                    | v16                                                                   |
| ------------------------------------------------------ | --------------------------------------------------------------------- |
| `code_block`, `code_inline`                            | `codeBlock`, `codeInline`                                             |
| `horizontalrule`                                       | `horizontalRule`                                                      |
| `cut`, `yfm_cut`                                       | `yfmCut`                                                              |
| `note`, `yfm_note`                                     | `yfmNote`                                                             |
| `anchor`, `block`, `yfm_block`, `layout`, `yfm_layout` | No built-in replacements. Use your own string IDs for custom buttons. |

For extracted extensions, use the keys you assigned in `items`. `ActionName` no longer includes `mermaid`, `quoteLink`, `foldingHeading`, `htmlBlock`, `yfm_html_block`, `mathInline`, `mathBlock`, `math_inline` or `math_block`. `ListName.math` was also removed.

```diff
- const id = ActionName.mermaid;
+ const id = 'mermaid';
```

If you collect analytics with `logger.on('action', handler)`, update filters for `source: 'keymap'` too. In both modes, shortcuts now report `codeInline`, `codeBlock`, `yfmCut` and `yfmNote` instead of `code_inline`, `code_block`, `yfm_cut` and `yfm_note`.

In the `toolbar-action` event and the `onAction` callback, `attrs` is now `Record<string, unknown> | undefined`. Narrow each value before using it.

## Toolbar item types and CSS

If you used `ToolbarDataType.SingleButton` and similar constants, keep the expressions. Replace raw string values and CSS selectors. The `_id_<id>` suffix stays.

| v15           | v16              | CSS                                    |
| ------------- | ---------------- | -------------------------------------- |
| `s-button`    | `SingleButton`   | `.g-md-toolbar-group__single-button`   |
| `list-b`      | `ListButton`     | `.g-md-toolbar-group__list-button`     |
| `b-popup`     | `ButtonPopup`    | `.g-md-toolbar-group__button-popup`    |
| `r-component` | `ReactComponent` | `.g-md-toolbar-group__react-component` |

Check overrides for UIKit menus and suggestions inside the editor. Replace `.g-menu__group-label` with `.g-menu-legacy__group-label` and `.g-list__empty-placeholder` with `.g-list-legacy__empty-placeholder`.

## Custom toolbar components

These changes also apply to `toolbarsPreset` on `MarkdownEditorView`. Replace `ReactNode` (`r-node`) and `ReactNodeFn` (`r-node-fn`) with `ReactComponent`. Supply `component` and `width` instead of `content`. Replace the `ToolbarReactNodeData` and `ToolbarReactNodeFnData` types with `ToolbarReactComponentData`.

`ToolbarBaseProps` now contains only `editor`, `className` and `qa`. Replace the `focus` and `onClick` props with `focus` and `onAction` from `useToolbarContext()`. In `renderPopup`, return a React component and call the hook inside that component. The context now exposes `events` instead of `eventBus`.

Remove `noRerenderOnUpdate`. An `update` event no longer re-renders a `ReactComponent` automatically. Pass updated props or subscribe to the event. This example uses the `bold` item ID and a WYSIWYG preset that includes the `Bold` extension, such as `full`.

```tsx
import {useEffect, useState} from 'react';
import {
  type ToolbarBaseProps,
  ToolbarButtonView,
  useToolbarContext,
} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ActionStorage} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {boldItemView, boldItemWysiwyg} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';

export function BoldButton({editor, ...buttonProps}: ToolbarBaseProps<ActionStorage>) {
  const {events, focus, onAction} = useToolbarContext();
  const [active, setActive] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    function update() {
      setActive(boldItemWysiwyg.isActive?.(editor) ?? false);
      setEnabled(boldItemWysiwyg.isEnable?.(editor) ?? false);
    }

    update();
    events.on('update', update);
    return () => events.off('update', update);
  }, [editor, events]);

  function handleClick() {
    focus();
    boldItemWysiwyg.exec?.(editor);
    onAction('bold');
  }

  return (
    <ToolbarButtonView
      {...buttonProps}
      title={boldItemView.title}
      active={active}
      enabled={enabled}
      onClick={handleClick}
    >
      <strong>B</strong>
    </ToolbarButtonView>
  );
}
```

## Standalone Toolbar and FlexToolbar

When rendering `Toolbar` or `FlexToolbar` directly, pass `focus` and a stable `events` object. Emit `update` whenever editor state changes, including selection changes. In this example the parent increments `revision` on each change. `MarkdownEditorView` already handles updates for you.

```tsx
import {useEffect, useState} from 'react';
import {Toolbar, type ToolbarEvents} from '@gravity-ui/markdown-editor/common/toolbar';
import {EventEmitter} from '@gravity-ui/markdown-editor/common/utils';
import type {ActionStorage} from '@gravity-ui/markdown-editor/wysiwyg/core';
import type {WToolbarData} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';

type ActionsProps = {
  editor: ActionStorage;
  data: WToolbarData;
  focus(): void;
  revision: number;
};

export function Actions({editor, data, focus, revision}: ActionsProps) {
  const [events] = useState(() => new EventEmitter<ToolbarEvents>());
  useEffect(() => {
    events.emit('update', null);
  }, [events, revision]);

  return <Toolbar editor={editor} data={data} focus={focus} events={events} />;
}
```

Replace `onClick` with `onAction(id, attrs?)`. Remove the outer `ToolbarProvider`, the `ToolbarDisplay` type and the toolbar props `display`, `disableTooltip`, `disablePreview` and `disableHotkey`. UIKit controls mobile behavior. `ToolbarButtonView` still accepts `disableTooltip`.

`ToolbarButton`, `ToolbarButtonGroup` and `ToolbarListButton` are no longer public, along with their types `ToolbarButtonProps`, `ToolbarGroupProps` and `ToolbarListButtonProps`. Define the items in `data`. For a standalone button, use `ToolbarButtonView` from `/common/toolbar`. Pass `title`, `active`, `enabled`, `onClick` and either `icon` or `children`.

## Markdown and YFM

Check documents that pass through WYSIWYG before comparing saved Markdown as a string. The following examples show the input and what the editor writes back.

### Generic attributes

In `wysiwygConfig.extensionOptions.yfmConfigs`, remove `attrs` and `disableAttrs`. The editor no longer runs `markdown-it-attrs`. Remove `wysiwygConfig.disableMarkdownAttrs` as well. If you register `YfmConfigsSpecs` directly, pass `{}`. Generic attributes become literal text.

```diff
- text{#anchor .custom}
+ text\{#anchor .custom\}
```

Before you upgrade, change `# Title {id="chapter"}` and `# Title {#chapter .custom}` to `# Title {#chapter}`. Otherwise, WYSIWYG saves the attributes as text and links to `#chapter` break.

### Image sizes

In WYSIWYG, `ImgSizeSpecs` handles image sizes in the `yfm` and `full` presets. It still reads `=WxH`. Insertion commands and the WYSIWYG serializer now write `width` and `height`. Update your renderer or image processor if it expects the old syntax.

Check sizes before you call `insertImages`. Use a non-negative number with an optional unit or `%`. Pass it as a string, such as `'200'`, `'100px'` or `'50%'`. The command and the serializer skip `auto`, `calc(...)` and negative values without warning.

```diff
- ![alt](img.png "title" =200x100)
+ ![alt](img.png "title"){width="200" height="100"}
- ![](img.png =50%x)
+ ![](img.png){width="50%"}
```

### Custom image serializers

The `ImageToMarkdownParams` type from `/specs` was removed. The `imageToMarkdown()` factory in `/wysiwyg/extensions/specs` no longer accepts `renderExtra`. In JavaScript the old callback is silently ignored and its output is lost. For dimensions, use `ImgSizeSpecs`.

If your syntax allows attributes after the closing parenthesis, register your extension after the image specs. Call the previous serializer to keep existing output, including dimensions, then append the attributes with `state.write`.

```ts
import type {Extension, SerializerState} from '@gravity-ui/markdown-editor/wysiwyg/core';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import {imageNodeName} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';

export function withImageSuffix(
  renderSuffix: (state: SerializerState, node: Node) => string,
): Extension {
  return (builder) => {
    builder.overrideNodeSerializerSpec(
      imageNodeName,
      (serialize) => (state, node, parent, index) => {
        serialize(state, node, parent, index);
        state.write(renderSuffix(state, node));
      },
    );
  };
}
```

Add a matching parser for your syntax. If the extra text must stay inside `(...)`, replace the entire image serializer.

### YFM tables

Under `wysiwygConfig.extensionOptions.yfmTable`, remove `newCellAlignSyntax` and `cellBackground`. Background controls are available whenever table controls are enabled. `headerRows` stays opt-in. The editor reads legacy alignment classes and `align`, then saves the two axes separately.

```diff
- ||::{align="bottom-center"}
+ ||::{halign="center" valign="bottom"}
```

In ProseMirror attributes and CSS, replace `data-cell-align` with `data-halign` (`start`, `center`, `end`) and `data-valign` (`top`, `center`, `bottom`). The editor no longer adds `.cell-align-*` classes to cells. Update your CSS selectors.

```diff
- .cell-align-top-right
+ [data-halign="end"][data-valign="top"]
```

Transform 5.0.1 ignores legacy `bottom-center`, `middle-left`, `middle-center` and `middle-right` values until the markup is rewritten. See [table cell selection and clipboard](./how-to-use-table-cell-selection.md).

## Checkboxes

Remove `multiline` from `wysiwygConfig.extensionOptions.checkbox`. Remove `checkbox` entirely if you have no other options. Labels always support multiple lines. Shift+Enter inserts a line break in a label.

The checkbox now uses Transform styles and keeps inline formatting on paste. Replace `.g-md-checkbox`, `.g-md-checkbox__input` and `.g-md-checkbox__label` in editor styles with `.checkbox`, `.checkbox > input[type="checkbox"]` and `.checkbox > span`. Remove the `idPrefix` import. Checkbox IDs now get a prefix per document.

## Line numbers and wrapping in code blocks

In `wysiwygConfig.extensionOptions.codeBlock`, replace `lineNumbers.showByDefault` with `lineNumbersByDefault`. Remove `lineNumbers.enabled` and `lineWrapping.enabled`. Built-in code blocks always show both toggles. Line numbers and wrapping are off by default.

```diff
- codeBlock: {
-   lineNumbers: {enabled: true, showByDefault: true},
-   lineWrapping: {enabled: true},
- },
+ codeBlock: {lineNumbersByDefault: true},
```

The option applies to new blocks. Existing blocks keep the `showLineNumbers` setting from Markdown. The `LineNumbersOptions` type was removed. If you register `CodeBlockSpecs` directly, use `CodeBlockSpecsOptions` from `/wysiwyg/extensions/specs` with the field `lineNumbersByDefault?: boolean`.

## Logging

`Logger2` is now `Logger`, including the namespace for types such as `Logger.ErrorData`. The global `logger`, `globalLogger` and `MdEditorLogger` are gone. Pass a logger when creating the editor instead of calling `setLogger`.

To catch errors when parsing the initial Markdown, subscribe to `error` before the first render. A subscription in `useEffect` misses these errors. Unsubscribe when you unmount the editor.

```tsx
import {createRoot} from 'react-dom/client';
import {Logger, MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';

export function mountEditor(
  container: HTMLElement,
  markup: string,
  report: (data: Logger.ErrorData) => void,
) {
  const logger = new Logger();
  logger.on('error', report);

  const root = createRoot(container);
  root.render(<Editor logger={logger} markup={markup} />);

  return () => {
    root.unmount();
    logger.off('error', report);
  };
}

function Editor({logger, markup}: {logger: Logger; markup: string}) {
  const editor = useMarkdownEditor({logger, initial: {markup}});
  return <MarkdownEditorView editor={editor} stickyToolbar />;
}
```

If you only need events after the editor is created, use `editor.logger.on` and `editor.logger.off`. To write messages, keep the instance you passed in.

## ExtensionBuilder

Import `ExtensionBuilder` as a type from `@gravity-ui/markdown-editor/wysiwyg/core`. Use the builder passed to your extension. For priorities, read `builder.Priority.High` instead of `ExtensionBuilder.Priority.High`.

`builder.build()` is no longer public. To get the ProseMirror schema, pass all your extensions to `ExtensionsManager`.

```ts
import {ExtensionsManager, type Extension} from '@gravity-ui/markdown-editor/wysiwyg/core';

export function getSchema(extensions: Extension) {
  return new ExtensionsManager({extensions}).buildDeps().schema;
}
```

Use `schema.spec.nodes` for `builder.build().nodes()` and `schema.spec.marks` for `builder.build().marks()`. Each entry is now a `NodeSpec` or `MarkSpec`. Drop `.spec` after `.get(name)`.

Replace `addNode` and `addMark` with separate registrations for the schema, parser, serializer and optional view. Keep the token name as the parser key and the schema name in `tokenSpec.name`. If you omitted `tokenName` before, use the schema name as the key.

```diff
- builder.addNode(name, () => ({
-   spec,
-   fromMd: {tokenName, tokenSpec},
-   toMd,
-   view,
- }));
+ builder
+   .addNodeSpec(name, () => spec)
+   .addMarkdownTokenParserSpec(tokenName, () => tokenSpec)
+   .addNodeSerializerSpec(name, () => toMd)
+   .addNodeView(name, view);
```

For marks use `addMarkSpec(name, () => spec, priority)`, the same parser method, `addMarkSerializerSpec` and `addMarkView`. Remove the combined `ExtensionSpec`, `ExtensionNodeSpec` and `ExtensionMarkSpec` types. Type view factories as `NodeViewFactory` or `MarkViewFactory`.

Register each spec before you override it. `BaseSchemaSpecs` no longer registers the `doc` and `text` parsers or the `doc` serializer. Remove these overrides or the editor will fail to start.

When the editor starts, it validates each parser spec. If `tokenSpec.name` does not match a registered node or mark of the expected type, the editor throws an error. For a token with `ignore: true`, register only the parser.

### Node views

Move view factories out of the options of `CodeBlockSpecs`, `CheckboxSpecs`, `YfmCutSpecs`, `YfmTabsSpecs`, `MermaidSpecs` and `YfmHtmlBlockSpecs`. Call `addNodeView` once after registering the specs. If the full extension already registers the view, skip this step. `CodeBlock` itself still accepts `nodeview`. See [how to create an extension](./how-to-create-extension.md).

## TypeScript enums

Enums such as `ToolbarName` are now constant objects with literal types. Keep value expressions as they are. In a type annotation for one member, use `typeof` or the literal itself.

```diff
  import {ToolbarName} from '@gravity-ui/markdown-editor/toolbars';

- type Main = ToolbarName.wysiwygMain;
+ type Main = typeof ToolbarName.wysiwygMain;
  const main: Main = ToolbarName.wysiwygMain;
```

`ToolbarTooltipDelay` is now a value only. Numeric reverse lookups such as `ToolbarTooltipDelay[250]` no longer work. Use `ValueOf` for the union of allowed delays.

```diff
- import {ToolbarTooltipDelay} from '@gravity-ui/markdown-editor';
- type Delay = ToolbarTooltipDelay;
+ import {ToolbarTooltipDelay} from '@gravity-ui/markdown-editor/common/toolbar';
+ import type {ValueOf} from '@gravity-ui/markdown-editor/common/utils';
+ type Delay = ValueOf<typeof ToolbarTooltipDelay>;
```

## Transform and markdown-it

Use the types shipped with `markdown-it` 15. Remove `@types/markdown-it` if no other dependency needs it. Import plugins from `@diplodoc/transform/plugins/*` instead of `@diplodoc/transform/lib/plugins/*`. The heading ID helpers now come from Transform.

```ts
import type {MarkdownIt, StateCore, Token} from 'markdown-it';
import {getCustomIds, removeCustomIds} from '@diplodoc/transform/plugins/anchors/custom-id';
```

If you enable `md.linkify`, the defaults `fuzzyLink: true` and `urlAuth: true` allow bare domains and URLs with user information. Set either option to `false` under `md` to disable that behavior. Use the same options in the preview.

## Everything else

| Change                                                                                       | Migration                                                                                                                                             |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| ProseMirror ([#1669](https://github.com/gravity-ui/markdown-editor/pull/1669))               | Use `HTMLElement` for `NodeView.dom` and `MarkView.dom`. `DOMSerializer` ignores `nodes.text`. Move custom text handling out of that callback.        |
| Clipboard ([#1640](https://github.com/gravity-ui/markdown-editor/pull/1640))                 | Replace `serializeForClipboard(view, slice)` with `view.serializeForClipboard(slice)`. The result still contains `dom`, `text` and `slice`.           |
| `Mermaid`, `YfmHtmlBlock` ([#1695](https://github.com/gravity-ui/markdown-editor/pull/1695)) | Stop setting or checking the `newCreated` node attribute.                                                                                             |
| `Select` ([#1408](https://github.com/gravity-ui/markdown-editor/pull/1408))                  | Use UIKit `SelectOptionProps` and `content` for option labels. For custom labels, provide `getOptionText` for search.                                 |
| Lodash ([#1639](https://github.com/gravity-ui/markdown-editor/pull/1639))                    | Replace imports from `_/lodash.js` with direct imports from your own dependency. `useDebounce` now returns an `es-toolkit` debounced function.        |
| `YfmNote` ([#1615](https://github.com/gravity-ui/markdown-editor/pull/1615))                 | Empty titles and bodies stay empty. Saving in WYSIWYG changes `{% note warning %}` to `{% note warning "" %}`. Update the expected Markdown in tests. |
| `YfmCut` ([#1649](https://github.com/gravity-ui/markdown-editor/pull/1649))                  | When saving a `{% cut "" %}` block, the editor no longer fills an empty title or body with placeholder text. Check Markdown snapshots.                |
