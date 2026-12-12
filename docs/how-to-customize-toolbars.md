##### Getting started / Toolbars customization

## How to customize toolbars

### Understanding Presets

> **Important:** The editor uses two independent types of presets:

1. **Editor Preset** (`MarkdownEditorPreset`) - Defines the set of extensions and functionality available in the WYSIWYG editor. Configured via the `preset` property when initializing the editor.
   - Available values: `'zero'`, `'commonmark'`, `'default'`, `'yfm'`, `'full'`
   - Example: `useMarkdownEditor({ preset: 'default' })`

2. **Toolbar Preset** (`ToolbarsPreset`) - Defines which buttons appear in the toolbars and their order.
   - Configured via the **optional** `toolbarsPreset` property in the `MarkdownEditorView` component
   - Example: `<MarkdownEditorView toolbarsPreset={customToolbarPreset} />`

**How toolbar preset is determined:**

- **If `toolbarsPreset` is NOT provided** – automatically uses the toolbar preset matching the editor preset name
- **If `toolbarsPreset` is provided** – uses your custom toolbar configuration

For example:
```ts
// Editor preset is 'default', toolbar preset is also 'default' (automatic)
const editor = useMarkdownEditor({ preset: 'default' });
<MarkdownEditorView editor={editor} />

// Editor preset is 'default', but toolbar preset is custom (override)
const editor = useMarkdownEditor({ preset: 'default' });
<MarkdownEditorView editor={editor} toolbarsPreset={myCustomToolbar} />
```

### Toolbar Types

The editor currently provides six types of toolbars:

1. Visible toolbar in WYSIWYG mode
2. "Three-dots" menu in WYSIWYG mode
3. Visible toolbar in Markdown mode
4. "Three-dots" menu in Markdown mode
5. Selection-based toolbar in WYSIWYG (appears when text is selected)
6. Slash-triggered toolbar in WYSIWYG (appears when typing `/`)

More details can be found in [issue #508](https://github.com/gravity-ui/markdown-editor/issues/508).

### Toolbar Configuration

All six toolbars are configured using a shared dictionary of items and arrays defining the order of those items.

Built-in **toolbar presets** are available in the `gravity-ui/markdown-editor` repository:

- `zero`
- `commonmark`
- `default` — exported as `defaultPreset`
- `yfm`
- `full`

See the [combined toolbar presets](../packages/editor/src/bundle/toolbars/presets.ts) and the presets for [WYSIWYG](../packages/editor/src/wysiwyg/toolbars/presets.ts) and [Markdown](../packages/editor/src/markup/toolbars/presets.ts).

The presets, the toolbar items and the `ActionName` and `ToolbarName` constants are exported from `@gravity-ui/markdown-editor/toolbars`, starting with version 15.48.0.

Use `ToolbarItem` for a single button. You can omit `view.type` because it defaults to `ToolbarDataType.SingleButton`. For a list button, use `ToolbarItem<'ListButton'>` and set `view.type` to `ToolbarDataType.ListButton`.

Pass a combined preset to `MarkdownEditorView` to configure the toolbars for both modes. Each mode also exports its toolbar items and their order by preset name. Import `wysiwygToolbarsPresets` from `@gravity-ui/markdown-editor/wysiwyg/toolbars` or `markupToolbarsPresets` from `@gravity-ui/markdown-editor/markup/toolbars`.

> **Note:** These toolbar presets have the same names as editor presets for convenience. When you don't specify `toolbarsPreset`, the editor automatically selects the toolbar preset matching your editor preset name.

### Configuration Details

1. The `items` key contains a shared dictionary used across all six toolbars.
2. The `orders` key defines the display order of toolbar items.
3. Every ID listed in `orders` must have a corresponding entry in the `items` dictionary.
4. Each item used in a toolbar must also have its corresponding extension included in the editor's `extensions` section.
5. The main and hidden toolbars come only from the preset, so extend the built-in preset that matches your editor preset.

### Example Configuration

The `default` **editor preset** defines a set of extensions, while the `default` **toolbar preset** defines the toolbar configuration:

1. **Editor preset** - Extension set:
   [src/presets/default.ts#L10](https://github.com/gravity-ui/markdown-editor/blob/c1a23b649f2f69ad71a49989d66ba4a9224e40af/src/presets/default.ts#L10)
2. **Toolbar preset** - Toolbar items dictionary:
   [src/modules/toolbars/presets.ts#L308](https://github.com/gravity-ui/markdown-editor/blob/c1a23b649f2f69ad71a49989d66ba4a9224e40af/src/modules/toolbars/presets.ts#L308)
3. **Toolbar preset** - Toolbar order definition:
   [src/modules/toolbars/presets.ts#L316](https://github.com/gravity-ui/markdown-editor/blob/c1a23b649f2f69ad71a49989d66ba4a9224e40af/src/modules/toolbars/presets.ts#L316)

### Customizing the Toolbar

The library provides a set of predefined toolbar presets that cannot be overridden directly. If none of the built-in toolbar presets suit your needs, you can define a custom toolbar configuration. Below is an example of how to do that:

- [Live demo (custom preset)](https://preview.gravity-ui.com/md-editor/?path=/story/extensions-presets--custom)
- [Presets.stories.tsx](../demo/src/stories/presets/Presets.stories.tsx)
- [presets.ts](../demo/src/stories/presets/presets.ts)
- [toolbars.ts](../demo/src/defaults/toolbars.ts) — the playground preset: the built-in `full` preset extended with buttons of connected extensions

#### Step 1: Define your custom toolbar preset

Create a `ToolbarsPreset` object with `items` and `orders`:

```ts
export const toolbarPresets: Record<string, ToolbarsPreset> = {
    custom: {
        items: {
            [Action.undo]: {
                view: undoItemView,
                wysiwyg: undoItemWysiwyg,
                markup: undoItemMarkup,
            },
            [Action.redo]: {
                view: redoItemView,
                wysiwyg: redoItemWysiwyg,
                markup: redoItemMarkup,
            },
            [Action.bold]: {
                view: boldItemView,
                wysiwyg: boldItemWysiwyg,
            },
            [Action.italic]: {
                view: italicItemView,
                markup: italicItemMarkup,
            },
            [Action.colorify]: {
                view: colorifyItemView,
                wysiwyg: colorifyItemWysiwyg,
                markup: colorifyItemMarkup,
            },
        },
        orders: {
            [Toolbar.wysiwygMain]: [[Action.colorify], [Action.bold], [Action.undo, Action.redo]],
            [Toolbar.markupMain]: [[Action.colorify], [Action.italic], [Action.undo, Action.redo]],
        },
    },
};
```

#### Step 2: Use your custom toolbar preset with the editor

```ts
import {useMarkdownEditor, MarkdownEditorView} from '@gravity-ui/markdown-editor';
import {toolbarPresets} from './your-toolbar-presets';

function MyEditor() {
    // Initialize editor with an editor preset (defines functionality)
    const editor = useMarkdownEditor({
        preset: 'default', // or 'zero', 'commonmark', 'yfm', 'full'
    });

    return (
        <MarkdownEditorView
            editor={editor}
            toolbarsPreset={toolbarPresets.custom} // Override with custom toolbar preset
        />
    );
}
```

> **Key point:** By providing `toolbarsPreset`, you override the default toolbar configuration. Without it, the editor would use the built-in `'default'` toolbar preset (matching the editor preset name).

### Migrating Toolbar Items to v16

Each `ToolbarDataType` value now matches its key. Keep using `ToolbarDataType.ListButton` from `@gravity-ui/markdown-editor/common/toolbar` as a value. In type annotations, replace `ToolbarItem<ToolbarDataType.ListButton>` with `ToolbarItem<'ListButton'>`. Use `ToolbarItem<ToolbarDataType>` for any item.

Update raw strings in custom presets and saved configurations before loading them. The editor no longer recognizes the old values. Rebuild extensions that include these strings in their output.

| Old value | New value | Old CSS element | New CSS element |
| --- | --- | --- | --- |
| `s-button` | `SingleButton` | `__s-button` | `__single-button` |
| `list-b` | `ListButton` | `__list-b` | `__list-button` |
| `b-popup` | `ButtonPopup` | `__b-popup` | `__button-popup` |
| `r-component` | `ReactComponent` | `__r-component` | `__react-component` |
| `r-node` | `ReactNode` (deprecated) | — | — |
| `r-node-fn` | `ReactNodeFn` (deprecated) | — | — |

Replace the element suffixes in custom styles and test selectors. The `.g-md-toolbar-group` block name stays the same. Keep the `_id_` modifier and the item ID. For example, `.g-md-toolbar-group__s-button_id_bold` becomes `.g-md-toolbar-group__single-button_id_bold`.

### Migrating Main and Hidden Toolbars

Version 16 removes the `MarkdownEditorView` props for the main and hidden toolbars. Their content moves to the orders of `toolbarsPreset`:

| Removed prop | Order |
| --- | --- |
| `wysiwygToolbarConfig` | `ToolbarName.wysiwygMain` |
| `wysiwygHiddenActionsConfig` | `ToolbarName.wysiwygHidden` |
| `markupToolbarConfig` | `ToolbarName.markupMain` |
| `markupHiddenActionsConfig` | `ToolbarName.markupHidden` |

Start from the toolbar preset that matches the editor configuration and change only the orders you need. Move a custom button to `items`. Put its presentation in `view` and its actions in `wysiwyg` and `markup`. Single buttons and popup buttons support `view.theme`. A list button uses `view.alwaysActive` and appears as `{id, items}` in the order. A custom React component receives `view.qa` unless its mode-specific `props.qa` overrides it.

```ts
import {PaperPlane} from '@gravity-ui/icons';
import type {ToolbarsPreset} from '@gravity-ui/markdown-editor';
import {ToolbarName as Toolbar, yfm} from '@gravity-ui/markdown-editor/toolbars';

const publishActions = {exec: publish, isActive: () => false, isEnable: () => true};

const toolbarsPreset: ToolbarsPreset = {
    items: {
        ...yfm.items,
        publish: {
            view: {title: 'Publish', icon: {data: PaperPlane}, qa: 'publish'},
            wysiwyg: publishActions,
            markup: publishActions,
        },
    },
    orders: {
        ...yfm.orders,
        [Toolbar.wysiwygMain]: [...yfm.orders[Toolbar.wysiwygMain], ['publish']],
        [Toolbar.markupMain]: [...yfm.orders[Toolbar.markupMain], ['publish']],
    },
};
```

If the editor still uses the `selectionContext.config` or `commandMenu.actions` extension option, omit the matching order so the option keeps working:

```ts
const {[Toolbar.wysiwygSelection]: _selection, [Toolbar.wysiwygSlash]: _slash, ...orders} =
    yfm.orders;

const toolbarsPreset: ToolbarsPreset = {items: yfm.items, orders};
```

### Selection and Slash Toolbars

Use `ToolbarName.wysiwygSelection` for the toolbar shown when selecting text, and `ToolbarName.wysiwygSlash` for the menu opened by `/`. Both use the same `items` dictionary and WYSIWYG actions as the main toolbar.

```ts
import type {ToolbarsPreset} from '@gravity-ui/markdown-editor';
import {
    ActionName as Action,
    ToolbarName as Toolbar,
    full,
} from '@gravity-ui/markdown-editor/toolbars';

const customToolbarPreset: ToolbarsPreset = {
    items: full.items,
    orders: {
        ...full.orders,
        [Toolbar.wysiwygSelection]: [
            [Action.text],
            [Action.bold, Action.italic, Action.codeInline],
            [Action.colorify, Action.link],
        ],
        [Toolbar.wysiwygSlash]: [
            [Action.paragraph, Action.heading1, Action.heading2],
            [Action.bulletList, Action.orderedList, Action.codeBlock],
        ],
    },
};
```

Pass this preset to `<MarkdownEditorView editor={editor} toolbarsPreset={customToolbarPreset} />`. Include the extensions required by these actions, for example by initializing the editor with `preset: 'full'` for this configuration.

Selection orders preserve button groups and support the same buttons, lists, and React components as the main toolbar. A WYSIWYG item can use `condition: 'enabled'` to appear only when its action is enabled, or a `condition(state)` callback to control visibility. Embedded React components receive `disablePortal: true` by default to keep their popups inside the selection toolbar; their `wysiwyg.props` can override it.

Slash orders are flattened into a command list, including the entries of list buttons. Only executable buttons with WYSIWYG actions are included; React components and popup buttons are skipped. Search matches each command's ID, title, and optional `view.aliases`. Built-in headings support aliases from `h1` to `h6`.

Set a contextual order to `[]` to disable that toolbar. The `zero` toolbar preset disables both contextual toolbars by default. Contextual toolbars remain disabled on mobile.

#### Migrating existing configurations

The `wysiwygConfig.extensionOptions.selectionContext.config` and `wysiwygConfig.extensionOptions.commandMenu.actions` options are deprecated and remain supported for compatibility. An explicitly supplied contextual order in `toolbarsPreset` takes priority, including an empty array. If that order is omitted, the editor uses the corresponding extension option, or the built-in toolbar preset matching the editor preset.

This lets existing custom presets that configure only the main toolbars continue working. To migrate, move each button's presentation into `items[id].view`, its WYSIWYG behavior into `items[id].wysiwyg`, and its position into the appropriate contextual order. Placement, flipping, and ignored node options still belong to the extensions.

Changes to `toolbarsPreset` update both contextual toolbars without recreating the editor, including while their menus are open. Supply a new preset object when changing the configuration. Removing an override restores the extension or built-in configuration.

### Conditional Toolbar Items

Sometimes you may want to display different sets of toolbar items depending on certain conditions—for example, user permissions. In such cases, you can implement a getter function that returns the appropriate toolbar configuration based on parameters. Example:

```ts
type Falsy = false | 0 | 0n | '' | null | undefined;

export function isTruthy<T>(value: T): value is Exclude<T, Falsy> {
    return Boolean(value);
}

export const getToolbarPresets = ({
    enableColorify,
}): Record<string, ToolbarsPreset> => ({
    custom: {
        items: {
            [Action.undo]: {
                view: undoItemView,
                wysiwyg: undoItemWysiwyg,
                markup: undoItemMarkup,
            },
            [Action.redo]: {
                view: redoItemView,
                wysiwyg: redoItemWysiwyg,
                markup: redoItemMarkup,
            },
            [Action.bold]: {
                view: boldItemView,
                wysiwyg: boldItemWysiwyg,
            },
            [Action.italic]: {
                view: italicItemView,
                markup: italicItemMarkup,
            },
            [Action.colorify]: {
                view: colorifyItemView,
                wysiwyg: colorifyItemWysiwyg,
                markup: colorifyItemMarkup,
            },
        },
        orders: {
            [Toolbar.wysiwygMain]: [
                enableColorify && [Action.colorify],
                [Action.bold],
                [Action.undo, Action.redo],
            ].filter(isTruthy),
            [Toolbar.markupMain]: [
                enableColorify && [Action.colorify],
                [Action.italic],
                [Action.undo, Action.redo],
            ].filter(isTruthy),
        },
    },
});
```
