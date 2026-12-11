# Editor package

## Source layout and public entries

Use the existing directory that owns the feature. Keep extension-specific code with its extension and mode-specific code under its mode. Move code up only when it serves a wider purpose. Use `src/common/` for code independent of both engines. Add a public export only when an application or extension needs it.

| Entry | Source under `src/` | Purpose |
| --- | --- | --- |
| `.` | `index.ts`, `bundle/` | React hook, view, provider and context hook for the editor with both modes. Keep mode switching, the top toolbar and editor settings here. |
| `/toolbars` | `bundle/toolbars/` | Combined toolbar items and presets for `MarkdownEditorView`. |
| `/wysiwyg` | `wysiwyg/` | The ProseMirror editor and its options. |
| `/wysiwyg/core` | `wysiwyg/core/` | Editor core and extension API. |
| `/wysiwyg/extensions` | `wysiwyg/extensions/` | Built-in public WYSIWYG extensions. |
| `/wysiwyg/extensions/specs` | `wysiwyg/extensions/specs.ts` | Schema, Markdown parser and serializer specs. This entry must load without NodeViews or UI. |
| `/wysiwyg/utils` | `wysiwyg/utils/` | ProseMirror helpers. |
| `/wysiwyg/react-utils` | `wysiwyg/react-utils/` | React helpers for extensions and NodeViews. |
| `/wysiwyg/toolbars` | `wysiwyg/toolbars/` | WYSIWYG toolbar items and presets. |
| `/markup` | `markup/` | The editor wrapper for a CodeMirror view and its public type. |
| `/markup/commands` | `markup/commands/` | Built-in markup commands. |
| `/markup/utils` | `markup/utils/` | CodeMirror helpers and public facets. |
| `/markup/toolbars` | `markup/toolbars/` | Markup toolbar items and presets. |
| `/common` | `common/` | Public contracts shared by both modes. |
| `/common/utils` | `common/utils/` | Shared helpers. |
| `/common/react-utils` | `common/react-utils/` | Shared React hooks, error boundaries and renderer helpers. |
| `/common/toolbar` | `common/toolbar/` | Shared toolbar UI components and their types. |
| `/common/forms` | `common/forms/` | Shared form components. |
| `/i18n` | `i18n/` | Language setup and translations. |

Export from the root the types an application needs for options, view props, instance methods and events. Define public paths in [package.json](package.json).

## Imports and compatibility

- Inside `src/`, import ProseMirror and CodeMirror from their own packages. Use the `src/` alias between top-level folders.
- Import `/pm/*`, `/cm/*` and `/md-it/*` without a file extension. Export targets end in `.js` for runtime imports and `.d.ts` for types.
- Include the file extension under `/styles/*` and `/_/*`. Use `/_/*` at your own risk. Minor releases can move internal files and rename or remove their exports without a compatibility guarantee.

## Runtime isolation and checks

Both engines are installed. A mode entry and its subpaths must load without JavaScript or CSS from the other mode. This includes dependencies loaded by re-exports. Shared entries and `/i18n` must load without either engine. Keep `/wysiwyg/utils`, `/markup/utils` and `/common/utils` free of React, UIKit and CSS at runtime.

After changing exports or imports across modes, run `pnpm clean && pnpm build && pnpm test:bundle` from `packages/editor/`. The suite checks public imports in ESM and CommonJS, types with TypeScript NodeNext, and mode isolation with tree shaking disabled.
