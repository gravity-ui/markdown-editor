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

### Connect a directive while editing

Run `pnpm start` and open **Examples / Dynamic directives** in Storybook.
Choose **Connect rating** to turn `::ext-rating[3]` into stars in the open document.
Change the score and select **Markdown & preview**. The saved text contains the new score.
Select **toggle**, connect it and insert it to try a second extension.

Keep a registry for the lifetime of the editor. Registering or removing a renderer leaves the
document and undo history intact. Use one line per block and names matching `[a-z][a-z0-9-]*`.

```tsx
import {useEffect, useState} from 'react';
import {MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {DirectiveRegistry, DynamicDirectives} from '@gravity-ui/markdown-editor/wysiwyg/extensions';

function Example() {
    const [registry] = useState(() => new DirectiveRegistry());
    const [enabled, setEnabled] = useState(false);
    const editor = useMarkdownEditor({
        initial: {markup: '::ext-count[1]'},
        wysiwygConfig: {extensions: (builder) => builder.use(DynamicDirectives, registry)},
    });

    useEffect(() => {
        if (!enabled) return;
        return registry.register('count', (root, body, change) => {
            const button = document.createElement('button');
            button.textContent = body;
            button.disabled = !change;
            button.onclick = () => change?.(String(Number(body) + 1));
            root.append(button);
        });
    }, [registry, enabled]);

    return <>
        <button onClick={() => setEnabled(!enabled)}>{enabled ? 'Disconnect' : 'Connect'}</button>
        <MarkdownEditorView editor={editor} />
    </>;
}
```

A trusted renderer receives a fresh element, the text inside the brackets and an optional change
callback. It can return a cleanup function. Each change replaces the body in one editor transaction
and mounts the renderer again. Calling the function returned by `register` restores the source.

All clients sharing a document need the same block schema. They can register different renderers.
The specs-only entry exports `DynamicDirectivesSpecs` for clients that only need the source.

For preview, use `md.use(dynamicDirectivePlugin)` with HTML disabled. Mount each
`[data-dynamic-directive]` element with `registry.mount(element, element.textContent ?? '')`.
Omit the change callback for read-only output. Call the returned cleanup function before replacing the preview.
See the [demo](../demo/src/stories/examples/dynamic-directives/Editor.tsx).

#### Load modules

Use `registry.register(name, sandboxedDirective({title, markdown, view}))` for two self-contained
ES modules supplied as strings. The Markdown module exports synchronous `parse(body)` and
`serialize(value)` functions. The view exports a default function that takes `{root, value, change}`.
The [examples](../demo/src/stories/examples/dynamic-directives/examples.ts) show both modules.

Only connect code you trust. The module adapter needs a secure browser context and permission to run
inline and blob scripts inside a sandboxed frame. Each block gets its own frame with scripts enabled
and no same-origin access. Code can read the block body and consume browser resources.
Keep module selection outside the document. The demo accepts a pasted view, a file or an HTTPS URL
that supports CORS. The URL is fetched without credentials or redirects. Saving in the demo keeps
a Markdown snapshot in memory for the current session.
