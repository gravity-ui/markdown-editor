# AGENTS.md — gravity-ui/markdown-editor

## Following existing code

Where this file says nothing, copy the closest existing example in the repository: folder structure, file names, names of variables, functions, types and constants, class structure, React components and hooks, styles and CSS class names, i18n keys, exports, tests, demo stories. Add a new kind of file only if the repository already has one like it.

## API and module boundaries

- Add public API only for a supported consumer use case. Check re-exports and inherited members; keep implementation-only helpers internal.
- Preserve public API compatibility, including types and runtime behavior, unless the task explicitly includes a breaking change. Missing repository callers do not prove that a public API is unused.
- Reuse existing extension and lifecycle mechanisms. Add wrappers or dependencies between modules only when needed for the task; keep unrelated refactoring out of the diff.
- Keep subscription setup and cleanup in the same lifecycle owner. Update state before emitting events that report its change; account for listeners that change it again.
- Implement library features, including accessibility support, in the library. Demo code configures and demonstrates them.

## Testing

**Always run visual (Playwright) tests in Docker. Never run them locally.** Their setup, commands and screenshot rules are in [`demo/AGENTS.md`](demo/AGENTS.md); read it before writing or running a visual test.

Unit tests use Vitest and run with `pnpm test` from the root. Import `describe`, `it`, `expect`, hooks, and `vi` explicitly from `vitest`; globals are disabled.

Test names (`it`, `test`, and parameterized cases) must start with `should `, followed by a base-form verb.

Check for regressions against the base revision in the areas affected by the change: behavior, public API, data, UI/accessibility, performance/resources, package compatibility, and security/privacy. Include disabled paths when a feature flag exists. Distinguish intended changes from regressions.

Keep tests small and focused on observable behavior, with minimal mocks and no duplicate cases. Prefer the least costly tests that reliably verify the behavior being changed. Use more expensive tests, such as visual tests, only when cheaper tests cannot provide the required coverage.

In `packages/`, put each new unit test in the nearest `__tests__/` directory. Preserve the source filename's spelling and case (`EmojiSpecs.test.ts`, `plugin.test.ts`). Add new cases to an existing test in place.

Type contract tests follow the same rules in every package:

- Store them in the package's `tests/types/` directory as `*.types.ts`.
- Check source API contracts with the package's `typecheck` command. Contracts that import the built package may use a separate TypeScript configuration and command, run after a fresh build as part of package tests and CI. This does not require a build in `typecheck`.
- Use explicit type assignments to check result types, methods, and overloads.
- Use `@ts-expect-error` for inputs or assignments that must be rejected. The check must fail if the expected error disappears.
- Keep each contract check in a small function or type alias. Use Vitest for runtime behavior and the built-package checks below for consumer imports.

### Built editor packages

When adding a workspace editor extension with independent mode entry points, keep `pnpm test` for Vitest. Define `test:package` to build once and run `test:imports` and `test:package-types` in parallel. Add a root `ci:test:package` command to run this target for eligible packages and call it in a separate CI step.

- In `tests/types/package/exports.types.ts`, check each public path with both TypeScript resolution modes side by side (`import` and `require`). Compare all exported value types with the source module. Compare public type exports separately on every path that exposes them. Keep detailed signatures in source contracts. For example, compare `BannerOptions` from the root and `./wysiwyg` separately to its source type. `tests/types/tsconfig.package.json` extends `./tsconfig.json` and includes `package/*.types.ts`. Run it using `tsc -p tests/types/tsconfig.package.json --noEmit`.
- `test:imports` runs `node --test "tests/package-imports/*.mjs"`. Give each JavaScript path one test for both loaders, e.g. `root.mjs`, `markup.mjs` and `wysiwyg-utils.mjs` for `./wysiwyg/utils`. Import the built package by its public name. Where an application fixture is needed, put `<path>-consumer.ts` and `<path>-consumer.cts` next to the test, with a shared assertion for one representative use. Exercise edge cases in Vitest.

### Storybook and visual tests

- Give each block a `demo/src/stories/<block>/` directory. Reserve `stories/examples/` for editor-wide scenarios and examples that combine blocks.
- Put named stories in `<Name>.stories.tsx`. Take `args.initial` from the adjacent `content.ts`. A story with its own component can use `render`. Configure the editor in `<Name>.tsx` using `PlaygroundLayout`. Import the block CSS in the example and in any standalone preview that renders it.
- Build example toolbars from `commonmark`. Keep hidden toolbars empty and add the block's button as the last group. Put toolbar settings shared by examples in `demo/src/defaults/`.
- Keep a block's visual scenarios in `demo/tests/visual-tests/<Name>.visual.test.tsx`. Call `composeStories()` there when the story can load in the test runner. Use `<Name>.helpers.tsx` when a second test file uses the stories or when Playwright must load their CSS in the browser.
- Import ready-made Markdown from the story's `content.ts`, including samples specific to a test. Keep `initial=""` inline. Build variations such as repeated paragraphs or computed dimensions in the test.
- Keep `openSettings()` and option locators in the class for each block. Extract a repeated sequence to `core/actions.ts` when the steps match across blocks. Leave individual Playwright calls in place. Measure in the block class and assert expected geometry in the test.

## Code style

Prettier owns formatting, ESLint and Stylelint own the rest. One command applies the fixes of all three:

```bash
pnpm fix:lint
```

It covers `*.{js,jsx,mjs,ts,tsx,css,scss}` across the whole repository. Its output lists every file Prettier went through along with the problems that need a human. `pnpm lint` reports the problems alone, without touching files, and is what CI runs on every pull request.

- Never format code by hand, and never reformat lines you did not change.
- Read `git status` after a fix run and commit only the files your change belongs to.
- An `eslint-disable` comment that no longer suppresses anything is an error. Remove it instead of keeping it for safety.
- A linter warning that a change introduces is fixed like an error, in the code itself; an `eslint-disable` comment does not fix it. Warnings already in `main` stay as they are, even when CI / Verify Files shows them in the pull request diff.
- Use `T[]` for arrays and object shorthand (`{foo}`).
- Use `import type {Foo, Bar} from './foo'` when importing only types. When importing values and types together, mark each type inline (`import {createFoo, type Foo} from './foo'`).
- In new code, place the main class or function above helper function declarations. Declare types, interfaces, and constants (including arrow functions) before use. Keep declarations needed during module initialization in execution order.
- Where the linter is silent, follow the file you are editing.
- Shared rules live in `infra/linters/`; per-package overrides are in the root `eslint.config.mjs`.

## Styles

- Sizes are written without CSS math functions: `calc()`, `min()`, `max()`, `clamp()`. Change the layout so the value is not needed, or derive it from Sass variables with static values, which Sass computes at build time. A math function stays only where an operand is known at runtime: a percentage, viewport units, `lh`, or a custom property set from script.

## Extensions

The private [editor extension](packages/editor-example-extension/src/wysiwyg/extensions/Example/Example.ts) registers its specs, node view and selection plugin. Its [markup command](packages/editor-example-extension/src/markup/commands/insertExample.ts) inserts a line starting with `::example`. The [markdown-it plugin](packages/plugin-example/src/example/plugin.ts) parses that line.

Use this layout under `packages/editor/src/extensions/` for a built-in WYSIWYG extension and under `src/wysiwyg/extensions/` in a standalone editor package. Replace `Block` with the extension name. Add each part when the block needs it. Keep fixes and additional cases in their existing files. Move an existing implementation, such as `Bold/index.ts`, in a separate change.

```text
Block/
  Block.ts                         # registration and extension lifecycle
  types.ts                         # public options
  const.ts                         # action names
  keymap.ts                        # extension shortcuts
  commands/<command>.ts            # one WYSIWYG command
  BlockSpecs/                      # custom node or mark
    BlockSpecs.ts                  # specs extension passed to builder.use()
    const.ts                       # schema node and attribute names
    schema.ts
    parser.ts
    serializer.ts
  BlockNodeView/                   # custom node view
    NodeView.ts                    # .tsx when the class uses JSX
    NodeView.scss                  # styles for the view
    components/                    # React components rendered by this view
  plugins/<Name>Plugin/            # one directory per ProseMirror plugin
    plugin.ts                      # plugin and its operations
    keymap.ts                      # shortcuts owned by the plugin
    components/                    # React UI rendered by the plugin
```

Import internal names directly from their defining files, including `NodeView`, `plugin`, `types` and `const`. Internal `index.ts` files that forward imports hide dependencies and can pull unrelated code into the same bundle. Reserve explicit re-exports for public package entry points. Prefer named source files for those entries and map the public paths in `package.json`. Use `export type` for types.

Keep a form with the code that renders it. A node view renders its form from `components/`. A tooltip plugin renders its panel from `components/<Name>Toolbar.tsx`. Group a form and its fields in `components/Settings/` when the owner also contains UI for another task. Put types used by both the form and panel in `Settings/types.ts`. Share a form component in `src/wysiwyg/components/settings/` once two blocks use it. Each field imports its adjacent stylesheet. The form stylesheet owns the layout.

- Specs register a node with three calls: `addNodeSpec()`, `addMarkdownTokenParserSpec()` and `addNodeSerializerSpec()`; a mark with `addMarkSpec()`, `addMarkdownTokenParserSpec()` and `addMarkSerializerSpec()`. A NodeView or a mark view is registered in the main extension with `addNodeView()` or `addMarkView()`.
- Class names come from `cn`; element state is a modifier.
- CSS blocks and elements are kebab-case: `.g-md-some-block__some-element`. A NodeView block ends with `-nodeview`.
- A set of named constants is a plain object with `as const`.
- Each field of a public options type has a comment with its behavior and default.
- Place each markup command in `markup/commands/<command>.ts`. For block insertion, reuse `replaceOrInsertAfter()`. A mode-specific entry can import it directly through the editor's `_/markup/commands/helpers.js` export to keep WYSIWYG out of its dependency tree.
- An unused translation key is deleted.
- A markdown-it plugin emits one token stream; extra data goes to `token.meta`.
- A markdown-it plugin only parses. The serializer lives in the extension and writes through `state`.

## Package naming

Published `@gravity-ui/*` packages live directly in `packages/`. The npm name starts with the target (`editor`, `viewer` or `plugin`), and the entity name comes before its kind:

| Package | npm name | Directory |
|---------|----------|-----------|
| Editor extension | `@gravity-ui/markdown-editor-<name>-extension` | `packages/editor-<name>-extension` |
| Viewer extension | `@gravity-ui/markdown-viewer-<name>-extension` | `packages/viewer-<name>-extension` |
| markdown-it plugin | `@gravity-ui/markdown-plugin-<name>` | `packages/plugin-<name>` |

- The directory name is the npm name without the `@gravity-ui/markdown-` prefix.
- Examples: `packages/editor-banner-extension` and `packages/plugin-banner`.

## Package structure

Give an optional block its own editor package. A child used only with its parent has a sibling directory in the same package. Export both extensions by name so the application can register them. Give a child its own package when an application can use it independently.

New editor packages split code by mode:

```
src/
  wysiwyg/
    extensions/
      <Extension>/
  markup/
    commands/
      <command>.ts
  toolbar/
    view/
      items.ts
    wysiwyg/
      items.ts
      presets.ts   # optional
    markup/
      items.ts
      presets.ts   # optional
    items.ts       # both modes
    presets.ts     # both modes, optional
```

Keep WYSIWYG and markup independently importable. Each mode imports its own implementation and mode-neutral files. Only the combined entry point composes both. A public entry point exports each name directly from the source module, even if another public path exposes it too. For example, the root and `./markup` both export `insertBanner` from the command file. Check the core editor's available imports in [its export map](packages/editor/package.json).

Public import paths in `package.json` are relative to the package name. Keep a markup entry even for a WYSIWYG-only package, using `export {};` until it has a public API.

```text
.                  # Combined toolbars and entities from both modes
  wysiwyg          # WYSIWYG extensions and toolbar items
    specs          # When the package exposes specs or schema names
    utils          # When an application or another package needs a helper
  markup           # CodeMirror commands, extensions and toolbar items
    utils          # Same external-use condition as WYSIWYG
```

### Shared files

Keep a helper with its only caller. When a second module needs it, create a file named after the function in the nearest directory shared by both callers.

```text
src/
  utils/
    <function>.ts          # Used in both editing modes
  wysiwyg/
    extensions/
      <Block>/
        utils/
          <function>.ts    # Shared within this block
    utils/
      <function>.ts        # Shared by WYSIWYG blocks
    utils.ts               # Public helper exports, when needed
    specs.ts               # Public specs and schema names, when needed
    mixins.scss
    variables.scss
  markup/
    utils.ts               # Public helper exports, when needed
  i18n/
    <block>/
      en.json
      ru.json
      i18n.ts
```

- Both public helper entries can export the same cross-mode function directly from its source.
- Give each block its own dictionaries, starting with the first block in the package. Register them with `registerKeyset()` in the adjacent `i18n.ts` and import the translator directly. Each block owns its wording.
- Put WYSIWYG Sass mixins and variables in the mode's stylesheets, even for a single consumer. Component stylesheets load them with `@use`. Name sizes by purpose (`$row-height`). Add the component name when two sizes serve the same purpose.

### Toolbars

Keep the labels and icons for every item in `toolbar/view/items.ts`, including single-mode items. Add behavior in the corresponding mode's `items.ts`. Combine modes in `toolbar/items.ts`. Add each new button to the existing item files. Add `presets.ts` when the package supplies a button layout.

Place toolbar React components in `toolbar/view/components/`. Prefix mode variants with `W` and `M`, as in `WToolbarColors` and `MToolbarColors`. A component imports its adjacent, same-name stylesheet. Keep a single action call in the mode's `items.ts`. Put a handler imported by a React component in its own file beside the mode's `items.ts`.

### Markdown-it packages

Implement new block syntax in `packages/plugin-<name>/`. Put a child's directive in a sibling directory when it is part of the parent's syntax. The editor registers the plugin when registering its parser. Within each `src/<block>/` use the same file names for the same operations:

| File | Responsibility |
|------|----------------|
| `plugin.ts` | Register the Markdown rules and renderer. |
| `const.ts` | Token and class names, supported values and defaults. |
| `utils.ts` | Read directive attributes into the block model when needed. |
| `attrs.ts` | Build HTML attributes from the model when needed. |
| `_styles.scss` | Style the HTML emitted for this block. |

Export plugin names directly from the defining files at the package boundary. The package's `src/styles.scss` loads each block and part stylesheet directly with `@use`. Publish one `./styles.css` for all blocks. The application explicitly imports this CSS for WYSIWYG and for an independent preview. In new packages, show that import in both consumer READMEs alongside editor registration or plugin setup respectively. The editor's UI components still import their own styles.

### Viewer extensions

For a single-component viewer extension, place the public component and its props type together in `src/<Name>.tsx`. Put internal React components beside it, as in `YfmPageConstructorContent.tsx`. The public entry explicitly exports the component and its props type from the defining file.

## Dependencies

- A package that published code imports at runtime goes to `dependencies`, unless the application provides it.
- A package that the application provides is a peer: React, UIKit, `@gravity-ui/components`, `markdown-it`, Diplodoc packages, and the editor or the viewer that an extension package extends.
- A third-party package used only by the demo goes to `devDependencies` of `demo/package.json`.

## Moving code

- A file moves to another package with `git mv`. `git diff --staged -M --stat` shows it as renamed, not as deleted and added.
- A moved file changes only where the move requires it; other edits go into a separate pull request, so git still detects the rename.

## Imports

- Outside `packages/editor`, a ProseMirror or CodeMirror module re-exported in `packages/editor/src/pm/` or `packages/editor/src/cm/` is imported from `@gravity-ui/markdown-editor/pm/*` or `@gravity-ui/markdown-editor/cm/*`.
- Outside `packages/editor`, an editor module missing from the public API is imported from `@gravity-ui/markdown-editor/_/…`, not copied.
- Inside `packages/editor/src`, ProseMirror and CodeMirror modules come from their own packages, and imports between top-level folders use the `src/` alias.

## Documentation

Project docs live in `docs/`. Read the relevant file before working on the corresponding area:

| When you're working on… | Read |
|--------------------------|------|
| Visual / Playwright tests | [`docs/how-to-add-visual-test.md`](docs/how-to-add-visual-test.md) |
| Creating a new extension | [`docs/how-to-create-extension.md`](docs/how-to-create-extension.md) |
| Core exporters | [`docs/core-exporters.md`](docs/core-exporters.md) |
| Adding Markdown text bindings | [`docs/how-to-add-text-binding-extension-in-markdown.md`](docs/how-to-add-text-binding-extension-in-markdown.md) |
| Customizing toolbars | [`docs/how-to-customize-toolbars.md`](docs/how-to-customize-toolbars.md) |
| Customizing the editor | [`docs/how-to-customize-the-editor.md`](docs/how-to-customize-the-editor.md) |
| Adding preview | [`docs/how-to-add-preview.md`](docs/how-to-add-preview.md) |
| GPT / AI extensions | [`docs/how-to-connect-gpt-extensions.md`](docs/how-to-connect-gpt-extensions.md) |
| Contributing guidelines | [`docs/guidelines-contributions.md`](docs/guidelines-contributions.md) |

## Stack

- TypeScript, React 18
- CodeMirror 6, ProseMirror
- Vitest (unit), Playwright (visual/e2e)
- pnpm + nx monorepo
- Podman / Docker for containerized test runs

## Commits and pull requests

- Base commit messages on the staged diff (amend: the full resulting diff against the original commit's parent), and PR titles/descriptions on the full merge-base-to-head diff against the actual target branch.
- Write commit subjects and PR titles in concise English (B1), using Conventional Commits: `type: result`. Keep body/footer for essential context. Reuse the main commit's subject as the PR title if it describes the whole result.
- Use a scope in commit subjects and PR titles when it identifies one area of responsibility shared by all changes. Omit it for changes across independent areas or when no precise name fits. Choose scopes by meaning, not file names. Use an extension name only for changes limited to one of several extensions in a package; for a single-extension package, name a narrower area or omit the scope. Never use a package name, its abbreviation or its directory as scope.
- Explain breaking changes; prefer `feat!:` for breaking features. A `BREAKING CHANGE:` body/footer is allowed with or without `!`. Label PRs with breaking changes `breaking change`, and create or comment on an issue with the same label.
- Publish new PRs as drafts.
- Write PR descriptions in plain English (A2–B1): problem, resulting behavior, limitations, and what tests protect. Reference related issues; use `Fixes #123` only when resolving them. Follow a PR template if provided; keep small PR descriptions to a few sentences. Omit successful checks covered by CI or required by AGENTS.md; report failures. Keep accurate titles/descriptions unchanged.
- Use base branches for PR stacks. Omit stack relationships and merge order from titles/descriptions.
