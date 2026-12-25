##### Develop / Extension creation

## How to Create Extension

Let us examine the process of creating an extension based on the Mermaid extension, which enables the insertion and manipulation of Mermaid diagrams.

### WYSIWYG and Markup Modes

The initial point of focus is the fact that the editor operates in two distinct modes: WYSIWYG (What You See Is What You Get) and markup. The extension of the editor refers to the enhancement of the WYSIWYG functionality. In markup mode, the editor executes the standard conversion of either markdown markup or advanced markdown markup ([YFM](https://diplodoc.com/docs/en/syntax/), for example), depending on the integrated plugins. In the markup mode, we can verify that the plugin functions properly, and that the syntax inputted into the editor is accurately reflected in the preview. It is crucial at this stage to ensure that the markup translates correctly into HTML code.

In our example with the `mermaid` plugin, the code for the markup mode [can be found](https://github.com/gravity-ui/markdown-editor/blob/main/demo/md-plugins.ts#L52) in the `demo/mdplugins.ts` file.

> The development of a markdown plugin is not the focus of this discussion, but we would like to draw your attention to the extensions [we have implemented for YFM](https://github.com/diplodoc-platform?q=-extension&type=all&language=&sort=). It has recently endorsed the syntax of [directives](https://github.com/makhnatkin/markdown-it-directive), which is a [proposal within the CommonMark specification](https://talk.commonmark.org/t/generic-directives-plugins-syntax/444). We recommend incorporating this syntax into new Markdown plugins.

### Step by Step Guide

#### 1. Create a Specification

Register each part separately: `addNodeSpec` for the schema, `addMarkdownTokenParserSpec` for parsing Markdown tokens, and `addNodeSerializerSpec` for serialization.

Register a custom NodeView separately with `addNodeView`, as shown in the next step.

````ts
const MermaidSpecsExtension: ExtensionAuto = (builder) => {
  builder
    .configureMd((md) => md.use(transform({runtime: 'mermaid', bundle: false}), {}))
    .addNodeSpec(mermaidNodeName, () => ({
      selectable: true,
      atom: true,
      group: 'block',
      attrs: {
        [MermaidConsts.NodeAttrs.content]: {default: ''},
        [MermaidConsts.NodeAttrs.class]: {default: 'mermaid'},
      },
      parseDOM: [],
      toDOM(node) {
        return ['div', node.attrs];
      },
      dnd: {props: {offset: [8, 1]}},
    }))
    .addMarkdownTokenParserSpec(mermaidNodeName, () => ({
      name: mermaidNodeName,
      type: 'node',
      getAttrs: ({content}) => ({content}),
    }))
    .addNodeSerializerSpec(mermaidNodeName, () => (state, node) => {
      state.write('```mermaid\n');
      state.ensureNewLine();
      state.write(node.attrs.content);
      state.ensureNewLine();
      state.write('```');
      state.ensureNewLine();
    });
};
````

#### 2. Add NodeView

To implement a custom NodeView, you need to implement the [prosemirror NodeView](https://prosemirror.net/docs/guide/#view.node_views) interface.

```ts
import type {EditorView, NodeView} from '@gravity-ui/markdown-editor/pm/view';
// ...

export class WMermaidNodeView implements NodeView {
  // ...
}
```

Register the NodeView with `addNodeView` in the extension that uses the specifications:

```ts
const MermaidExtension: ExtensionAuto<MermaidOptions> = (builder, options) => {
  builder
    .use(MermaidSpecsExtension)
    .addNodeView(
      mermaidNodeName,
      () => (node, view, getPos) => new WMermaidNodeView(node, view, getPos, options),
    );
};
```

The factory receives the extension dependencies (`schema`, `textParser`, `markupParser`, `serializer`, `actions`, `getExporter`) and returns a `NodeViewConstructor`; it runs after the schema is built. Marks are registered the same way with `addMarkView`, which expects a `MarkViewConstructor`.

See [Exporters](./core-exporters.md) for `getExporter`.

Register the node or mark spec before its view. `addNodeView` and `addMarkView` throw immediately if the matching spec is missing or already has a view.

See the [full example of the extension](https://github.com/gravity-ui/markdown-editor/tree/main/packages/editor-yfm-mermaid-extension/src/wysiwyg/extensions/Mermaid/MermaidNodeView) for more details.

#### 3. Add Plugins

The extension can be enhanced with [plugins](https://prosemirror.net/docs/guide/#state.plugins) as needed. Check out the [YfmTable extension](https://github.com/gravity-ui/markdown-editor/tree/main/packages/editor/src/wysiwyg/extensions/yfm/YfmTable/plugins/YfmTableControls) example, where plugins add a panel (a pop-up window) for working with columns and rows.

### Registration and Validation

Schema specs, Markdown token parsers, serializers, and views have separate registration methods. Multiple Markdown tokens can target the same schema entity without adding extra nodes or marks to the schema.

- `addNodeSpec` and `addMarkSpec` register schema specs. Mark priority controls the order of marks in the schema; equal priorities keep registration order.
- `addMarkdownTokenParserSpec` uses a Markdown token name as its key. The returned spec's `name` is the target schema entity; `node` and `block` require a node, and `mark` requires a mark. An ignored token (`ignore: true`) does not need a schema entity or serializer.
- `addNodeSerializerSpec` and `addMarkSerializerSpec` use schema entity names as keys. Every schema node and mark needs a serializer, except the root node.
- Duplicate registrations throw immediately. Each `override*` method requires a previous registration in the same collection. Overrides run in registration order and receive the previous result.

`ExtensionsManager` resolves spec callbacks after extensions are registered, then validates their final values against the registered schema specs before creating the ProseMirror schema. Unknown non-ignored parser targets and missing serializers cause a build error. Serializers whose target is absent from the corresponding schema collection are skipped with a warning. A schema entity without a non-ignored parser spec emits a warning through the configured logger. Root and text nodes are excluded from these warnings because the parser handles them directly.

### Load native extensions in an open editor

Pass the complete ordered list of runtime extensions to `setWysiwygExtensions`. The editor registers them after the extensions from its initial configuration. Each function receives the same builder as a built-in extension.

```ts
import type {Extension} from '@gravity-ui/markdown-editor/wysiwyg/core';

const {default: markdown} = await import('./rating-markdown');
const {default: rating} = await import('./rating-editor');

const extension: Extension = (builder) => {
  builder.configureMd((md) => md.use(markdown));
  builder.use(rating);
};

editor.setWysiwygExtensions([extension]);
```

To update a module, pass a new function in its place. Call `editor.setWysiwygExtensions([])` to remove all runtime extensions. With a standalone `WysiwygEditor`, use `setExtensions` instead. Apply the same Markdown plugins to your preview renderer.

The editor keeps its ProseMirror view and reparses the current Markdown. It rebuilds undo and redo groups against the new schema before installing the new plugins. Plugin state other than history starts fresh. Passing the same functions in the same order skips the update. A registration error leaves the previous configuration active.

Use Markdown for content that must survive removal. When an extension is disconnected, the remaining parser decides how to display its syntax. A custom attribute that the serializer omits cannot be restored from Markdown.

#### Try the demo

Open **Examples / Native extensions** in Storybook. Click **Connect rating** to turn `:rating[3]` into interactive stars. Change the rating and open **Markdown & preview**. Try **toggle** for a standalone block or **panel** for a container with editable Markdown. **Save** and **Reopen saved** keep a copy in memory until the page reloads.

Open **Edit modules or load a bundle** to change either module. Paste code, select a file or load an HTTPS URL that allows cross-origin requests. Each module must be a self-contained JavaScript ES module with a synchronous default function.

- The Markdown function receives a MarkdownIt instance and the exports of `@diplodoc/directive`. It registers parsing and preview rules.
- The editor function receives the extension builder and the exports of `@gravity-ui/markdown-editor/pm/state`. It can register nodes, marks, serializers, views, actions, key bindings and plugins.

**Only connect trusted modules.** The [demo loader](../demo/src/stories/examples/native-extensions/modules.ts) runs both modules in the page when you click **Connect** or **Update**. They have the same access as the application. Keep module selection under application control. Never load code from document content.

See the [complete module pairs](../demo/src/stories/examples/native-extensions/examples.ts) for all three examples.
