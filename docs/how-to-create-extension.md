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
Select **Connect rating** and click a star inside the sentence.
Select **poll**, connect it and choose a drink. Open **Markdown & preview** to see both edits.

To write an extension, open **Edit extension code or load a bundle**. Enter one directive
in **Initial Markdown**. Its name identifies the extension. For each module, paste code,
choose a file or supply an HTTPS URL that supports CORS. A URL overrides the corresponding
code field. The demo fetches the bundle without credentials or redirects.

Select **Connect** to activate existing occurrences or **Insert** to add one.
Use **Edit** and **Update** to replace a module while the document is open.
**Disconnect** restores the Markdown. **Save** keeps a Markdown snapshot in memory
until the page reloads.

#### Write the Markdown and view modules

The editor recognizes three forms before any module loads.

```md
Rate this example :rating[3] out of five.

::toggle{state=off}

:::poll[Choose your drinks]{multiple=true}
- [ ] Tea
- [ ] Coffee
:::
```

Names match `[a-z][a-z0-9-]*`. A name can have a label in brackets, a destination in
parentheses and attributes in braces, in that order. Inline directives need at least
one of these parts. A container ends with a separate `:::` line. Nested containers and
fenced code belong to its body. The outer module edits the whole container as one unit.

The Markdown module receives the full source and a directive object. Its `kind` is
`inline`, `leaf` or `container`. The object includes `name`, `source` and the raw values of
`label`, `destination`, `attributes` and `content` when present. Use `parseDirective(source)`
from the WYSIWYG extensions entry to inspect a single directive in the host.

For a counter, enter `:count[1]` and use this Markdown module.

```js
export function parse(source, {label}) {
    const count = Number(label);
    if (!Number.isInteger(count)) throw new Error('Expected an integer');
    return count;
}

export function serialize(count, {name}) {
    return ':' + name + '[' + count + ']';
}
```

The view receives the parsed value and an optional change callback. Preview omits the callback.

```js
export default function render({root, value, change}) {
    const button = document.createElement('button');
    button.textContent = String(value);
    button.disabled = !change;
    button.onclick = () => change(value + 1);
    root.append(button);
}
```

The editor accepts one complete directive of the original name and kind for each change.
It applies the replacement in a single transaction and mounts the view again.
A module error or invalid result leaves the stored source intact.
See the [three examples](../demo/src/stories/examples/dynamic-directives/examples.ts).

#### Connect the modules in an application

Keep a registry for the lifetime of the editor. Pass the two self-contained ES modules as strings.

```tsx
import {useEffect, useState} from 'react';
import {MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {
    DirectiveRegistry,
    DynamicDirectives,
    sandboxedDirective,
} from '@gravity-ui/markdown-editor/wysiwyg/extensions';

function Example({markdown, view}: {markdown: string; view: string}) {
    const [registry] = useState(() => new DirectiveRegistry());
    const editor = useMarkdownEditor({
        initial: {markup: 'Count :count[1] items.'},
        wysiwygConfig: {extensions: (builder) => builder.use(DynamicDirectives, registry)},
    });

    useEffect(() => {
        const render = sandboxedDirective({title: 'Count', markdown, view});
        return registry.register('count', render);
    }, [registry, markdown, view]);

    return <MarkdownEditorView editor={editor} />;
}
```

Only connect code you trust. Keep module selection outside the document. The adapter needs
a secure browser context and permission to run inline and blob scripts in a sandboxed frame.
Each occurrence gets its own frame with scripts enabled and no same-origin access.
Modules can read their directive and consume browser resources.

For a native view, pass `(root, directive, change) => cleanup` to `registry.register`.
The optional `change` callback takes the full Markdown string. Returning a cleanup function
is optional. The function returned by `register` disconnects the view.

For preview, use `md.use(dynamicDirectivePlugin)` with HTML disabled. Mount each
`[data-dynamic-directive]` element with `registry.mount(element, element.textContent ?? '')`.
Call the returned cleanup function before replacing the preview. See the
[demo](../demo/src/stories/examples/dynamic-directives/Editor.tsx).

Clients sharing a document need the same inline and block node specs.
They can register different views. Connecting or removing a view keeps the schema,
document and undo history intact. Clients that only need the source can use
`DynamicDirectivesSpecs` from the WYSIWYG specs entry.
