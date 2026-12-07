# AGENTS.md — gravity-ui/markdown-editor

Make only the changes the task requires. Record each out-of-scope finding in a short English comment next to the relevant code. Use `FIXME:` to describe what fails and when, or `TODO:` to state the next concrete change.

## Following existing code

When adding an editor extension, start with the private [reference editor package](examples/editor-example-extension). For new Markdown syntax, use its [companion markdown-it package](examples/plugin-example). Copy the parts your block needs and rename the example. Before publishing a copy, set its name and release version, remove `private`, configure the published files, repository and release tooling, and document the CSS import in its README. Register the new package in the [release configuration](.release-please/config.json). Verify the JavaScript and TypeScript entry points for every supported consumer.

Where this file says nothing, copy the closest existing example in the repository: folder structure, file names, names of variables, functions, types and constants, class structure, React components and hooks, styles and CSS class names, i18n keys, exports, tests, demo stories. Add a new kind of file only if the repository already has one like it.

## API and module boundaries

- Add public API only for a supported consumer use case. Check re-exports and inherited members; keep implementation-only helpers internal.
- Preserve public API compatibility, including types and runtime behavior, unless the task explicitly includes a breaking change. Missing repository callers do not prove that a public API is unused.
- Reuse existing extension and lifecycle mechanisms. Add wrappers or dependencies between modules only when needed for the task; keep unrelated refactoring out of the diff.
- Keep subscription setup and cleanup in the same lifecycle owner. Update state before emitting events that report its change; account for listeners that change it again.
- Implement library features, including accessibility support, in the library. Demo code configures and demonstrates them.

## Testing

**Always run visual (Playwright) tests in Docker. Never run them locally.** Their setup, commands and screenshot rules are in [demo guide](demo/AGENTS.md); read it before writing or running a visual test.

Unit tests use Vitest and run with `pnpm test` from the root. Import `describe`, `it`, `expect`, hooks, and `vi` explicitly from `vitest`; globals are disabled.

Test names (`it`, `test`, and parameterized cases) must start with `should `, followed by a base-form verb.

Check for regressions against the base revision in the areas affected by the change: behavior, public API, data, UI/accessibility, performance/resources, package compatibility, and security/privacy. Include disabled paths when a feature flag exists. Distinguish intended changes from regressions.

Keep tests small and focused on observable behavior, with minimal mocks and no duplicate cases. Prefer the least costly tests that reliably verify the behavior being changed. Use more expensive tests, such as visual tests, only when cheaper tests cannot provide the required coverage.

For new package unit tests, create `__tests__` beside the module being tested. Preserve the source filename's spelling and case. Add cases to existing test files in place.

```text
example/
  plugin.ts
  __tests__/
    plugin.test.ts
```

Use the layout below for source and built-package type contracts in every package.

- Check source API contracts with the package's `typecheck` command. Contracts that import the built package can use a separate TypeScript configuration and run after a fresh build.
- Use explicit type assignments to check result types, methods, and overloads.
- Use `@ts-expect-error` for inputs or assignments that must be rejected. The check must fail if the expected error disappears.
- Keep each contract check in a small function or type alias. Use Vitest for runtime behavior and the built-package checks below for consumer imports.

### Built editor packages

Copy the reference editor package's test scripts and the files for its public entries. In that package, `pnpm test` runs Vitest. Use the Node.js version in [`.nvmrc`](.nvmrc) and build the workspace dependencies. Then verify the built package locally from the workspace root:

```sh
pnpm --filter @gravity-ui/markdown-editor-example-extension test:package
```

It builds the extension once, then checks JavaScript imports and TypeScript declarations in parallel. Before publishing a copy, run the same command with its package name. To add CI coverage in a separate change, run the copy's `test:package` after building its workspace dependencies.

```text
tests/
  types/
    <name>.types.ts           # Source API signatures and rejected inputs
    tsconfig.package.json     # Extends the package root config and checks the built entries
    package/
      exports.types.ts        # Compare each entry with its source
      import.types.ts
      require.types.ts
  package-imports/
    root.mjs
    markup.mjs
    wysiwyg.mjs
    wysiwyg-specs.mjs
    <path>-consumer.ts        # Optional ESM application fixture
    <path>-consumer.cts       # Optional CommonJS application fixture
```

Use one JavaScript test file per public path and exercise both loaders in that file. Import the built package by name, exercise one representative use, and check that a mode entry excludes the other mode's dependencies. Cover edge cases in Vitest. For each public path, compare exported values and public types with their source under both resolution modes, as the reference does for `ExampleOptions`.

### Storybook and visual tests

Use the [demo guide](demo/AGENTS.md) for the editor layout, toolbar preset, Docker runner and screenshot conventions. Give each block a story directory. Use the general examples directory for editor-wide and multi-block scenarios.

```text
demo/
  src/
    defaults/                 # Toolbar settings shared by examples
    stories/
      <block>/
        <Name>.stories.tsx    # Named stories, including custom render functions
        <Name>.tsx            # Configure this example's editor
        content.ts            # Ready-made Markdown for stories and tests
      examples/
  tests/
    visual-tests/
      <Name>.visual.test.tsx  # All scenarios for the block
      <Name>.helpers.tsx      # Shared stories or stories whose CSS must load in the browser
    playwright/
      core/
        actions.ts           # Sequences repeated across blocks
```

Pass the sample as `args.initial`. Import the block CSS in the example and any standalone preview that renders it. Compose stories in the visual test when the runner can load them and only that file uses them. Keep empty input and computed test variations in the test. Measure elements in the block class and assert the expected geometry in the test.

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
- Shared lint rules and package overrides have these locations.

```text
infra/
  linters/
eslint.config.mjs            # Package overrides
```

## Styles

- Sizes are written without CSS math functions: `calc()`, `min()`, `max()`, `clamp()`. Change the layout so the value is not needed, or derive it from Sass variables with static values, which Sass computes at build time. A math function stays only where an operand is known at runtime: a percentage, viewport units, `lh`, or a custom property set from script.

## Extensions

The private [editor extension](examples/editor-example-extension/src/wysiwyg/extensions/Example/Example.ts) registers its specs, node view and selection plugin. Its [markup command](examples/editor-example-extension/src/markup/commands/insertExample.ts) inserts a `:::example` container directive. The [markdown-it plugin](examples/plugin-example/src/example/plugin.ts) parses the Markdown between its opening and closing fences.

Use the same block layout for built-in and standalone WYSIWYG extensions.

```text
packages/
  editor/
    src/
      extensions/
        <Block>/
  editor-<name>-extension/
    src/
      wysiwyg/
        extensions/
          <Block>/
```

Create each part when the block needs it. Keep fixes and additional cases in their existing files. Move existing implementations in a separate change.

```text
<Block>/
  <Block>.ts                  # Registration and extension lifecycle
  types.ts                    # Public options
  const.ts                    # Action names
  keymap.ts                   # Extension shortcuts
  commands/
    <command>.ts
  utils/
    <function>.ts             # Shared within this block
  <Block>Specs/               # Custom node or mark
    <Block>Specs.ts           # Schema, Markdown parser and serializer grouped by node or mark
    const.ts                  # Schema node and attribute names
  <Block>NodeView/            # Custom node view
    <Block>NodeView.ts        # Use .tsx when the class renders JSX
    <Block>NodeView.scss
    components/
      <Block>Settings.tsx     # Form rendered by this node view
  plugins/
    <Name>Plugin/
      <Name>Plugin.ts
      keymap.ts               # Shortcuts owned by the plugin
      components/
        <Name>Toolbar.tsx     # Panel rendered by the plugin
        Settings/
          <Block>Settings.tsx
          types.ts            # Types used by both the form and the panel
```

Import internal names directly from their defining files, including the named node view and ProseMirror plugin files. Internal `index.ts` files that forward imports hide dependencies and can pull unrelated code into the same bundle. Use `index.ts` for the public package root and each public mode entry. In `wysiwyg/specs.ts`, use `export *` from each public specs module and explicitly export public schema names from their defining files. Map the public paths in `package.json`. Use `export type` for types.

Keep a form with the code that renders it. Group its fields in a settings directory when the owner also renders unrelated UI. Move a component to the mode's shared settings directory once two blocks use it. Each field imports its adjacent stylesheet. The form stylesheet owns the layout.

- Specs register a node with three calls: `addNodeSpec()`, `addMarkdownTokenParserSpec()` and `addNodeSerializerSpec()`; a mark with `addMarkSpec()`, `addMarkdownTokenParserSpec()` and `addMarkSerializerSpec()`. A NodeView or a mark view is registered in the main extension with `addNodeView()` or `addMarkView()`.
- Class names come from `cn`; element state is a modifier.
- CSS blocks and elements are kebab-case: `.g-md-some-block__some-element`. A NodeView block ends with `-nodeview`.
- A set of named constants is a plain object with `as const`.
- Each field of a public options type has a comment with its behavior and default.

## Package naming

Place published packages directly under the workspace's package directory. Prefix their directory name with `@gravity-ui/markdown-` to get the npm name.

```text
packages/
  editor-<name>-extension/
  viewer-<name>-extension/
  plugin-<name>/
```

## Package structure

Give an optional block its own editor package. A child used only with its parent has a sibling directory in the same package. Export both extensions by name so the application can register them. Give a child its own package when an application can use it independently.

Keep mode entries independently importable. Each exports names directly from their defining files. In the reference, both the root and markup entries export `insertExample` from its command file. Only the combined entry composes both modes. For imports from the core editor, consult [its export map](packages/editor/package.json).

```text
src/
  index.ts                    # Package root: combined toolbar and both modes
  wysiwyg/
    index.ts                  # Public WYSIWYG entry
    specs.ts                  # Public specs or schema names, when provided
    utils.ts                  # Public helpers used by a consumer outside the package
    extensions/
      <Block>/                # See the block layout above
    components/
      settings/               # Form components used by two blocks
    utils/
      <function>.ts           # Shared between WYSIWYG blocks
    mixins.scss
    variables.scss
  markup/
    index.ts                  # Public markup entry, even for a WYSIWYG-only package
    utils.ts                  # Public helpers used by an external consumer
    commands/
      <command>.ts
  utils/
    <function>.ts             # Shared by both modes
  i18n/
    <block>/
      en.ts
      ru.ts
      i18n.ts
  toolbar/
    items.ts                  # Combine both modes
    presets.ts                # Optional combined button layout
    view/
      items.ts                # Labels and icons for all items
      components/
        <Component>.tsx
        <Component>.scss
    wysiwyg/
      items.ts                # WYSIWYG behavior
      presets.ts              # Optional WYSIWYG layout
    markup/
      items.ts                # Markup behavior
      presets.ts              # Optional markup layout
```

Public import paths relative to the package name:

```text
.
  wysiwyg
    specs                     # Only when there are public specs or schema names
    utils                     # Only when a consumer needs a public helper
  markup
    utils                     # Same external-use condition
```

Start an empty markup entry with `export {};`. Give each markup command its own file. For block insertion reuse `replaceOrInsertAfter()` from the editor's mode-specific module, as in the [reference command](examples/editor-example-extension/src/markup/commands/insertExample.ts).

### Shared files

- Keep a helper in its only caller. When another module needs it, put it in a file named after the function under their nearest shared utility directory. Both public helper entries can export a cross-mode helper directly from its source.
- Give each block its own dictionaries from the start. Register them in the adjacent `i18n.ts` with `registerKeyset()`, import the translator directly, and remove unused keys.
- Put WYSIWYG Sass mixins and variables in the mode's stylesheets, even for a single consumer. Load them with `@use`. Name sizes by purpose, for example `$row-height`. Qualify the name when two components require different sizes for the same purpose.

### Toolbars

Add buttons to the existing item files in the tree above. Keep a one-line action call in the mode's item file. Extract a handler imported by a React component into a sibling file. Add presets when the package provides a button layout. Keep toolbar React components together and prefix mode variants with `W` or `M`, as in `WToolbarColors` and `MToolbarColors`. Each component imports its adjacent stylesheet.

### Markdown-it packages

Implement a child's directive in a sibling directory when it is part of the parent's syntax. The editor registers the plugin with its parser. Use the directive parser for directive syntax, as in [Banner](packages/plugin-banner/src/banner/plugin.ts). The reference registers `:::example` with `registerContainerDirective()`.

```text
src/
  index.ts                    # Public markdown-it entry, exports block plugins directly
  styles.scss                 # Loads every block and part stylesheet with @use
  <block>/
    plugin.ts                 # Parsing rules and optional HTML renderer
    const.ts                  # Token and class names, supported values and defaults
    utils.ts                  # Read directive attributes, when needed
    attrs.ts                  # Build HTML attributes, when needed
    _styles.scss              # Style the emitted HTML
```

Include the attribute helpers and styles only when the block uses them. Emit one token stream and place extra data in `token.meta`. The editor extension serializes the document through `state`. Export the combined stylesheet as `styles.css` for all blocks. The application imports it explicitly for WYSIWYG and independent previews. Show the import in both consumer READMEs. Editor UI components import their own adjacent styles.

### Viewer extensions

```text
src/
  <Name>.tsx                  # Public component and its props type
  <Name>Content.tsx           # Internal component, when needed
```

Declare the props beside the public component. Export both by name from the public entry, using `export type` for props.

## Dependencies

- A package that published code imports at runtime goes to `dependencies`, unless the application provides it.
- A package that the application provides is a peer: React, UIKit, `@gravity-ui/components`, `markdown-it`, Diplodoc packages, and the editor or the viewer that an extension package extends.
- A third-party package used only by the demo goes to `devDependencies` in the demo manifest.

## Moving code

- A file moves to another package with `git mv`. `git diff --staged -M --stat` shows it as renamed, not as deleted and added.
- A moved file changes only where the move requires it; other edits go into a separate pull request, so git still detects the rename.

## Imports

Inside the editor, import ProseMirror and CodeMirror from their own packages. Use the `src` alias between top-level source directories. Outside the editor, use its re-export for each supported ProseMirror or CodeMirror module. Use its internal subpath for editor modules missing from the public API.

```text
packages/
  editor/
    src/
      pm/                     # ProseMirror re-exports
      cm/                     # CodeMirror re-exports

@gravity-ui/
  markdown-editor/
    pm/
      <module>
    cm/
      <module>
    _/
      <internal-module>
```

## Documentation

Project docs live in `docs/`. Use the guide, skill, or command listed for your task before you start.

| When you're working on… | Use |
|--------------------------|-----|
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

## Agent skills

- Store agent skills in `skills/<area>/<name>/SKILL.md`, using `docs` as the area for skills that write documentation.
- When adding a skill, add a row for its task to the [Documentation](#documentation) table. Link to its `SKILL.md` or list the command that runs it.

## Commits and pull requests

- Base commit messages on the staged diff (amend: the full resulting diff against the original commit's parent), and PR titles/descriptions on the full merge-base-to-head diff against the actual target branch.
- Write commit subjects and PR titles in concise English (B1), using Conventional Commits: `type: result`. Keep body/footer for essential context. Reuse the main commit's subject as the PR title if it describes the whole result.
- Use a scope in commit subjects and PR titles when it identifies one area of responsibility shared by all changes. Omit it for changes across independent areas or when no precise name fits. Choose scopes by meaning, not file names. Use an extension name only for changes limited to one of several extensions in a package; for a single-extension package, name a narrower area or omit the scope. Never use a package name, its abbreviation or its directory as scope.
- Explain breaking changes; prefer `feat!:` for breaking features. A `BREAKING CHANGE:` body/footer is allowed with or without `!`. Label PRs with breaking changes `breaking change`, and create or comment on an issue with the same label.
- Publish new PRs as drafts.
- Write PR descriptions in plain English (A2–B1): problem, resulting behavior, limitations, and what tests protect. Reference related issues; use `Fixes #123` only when resolving them. Follow a PR template if provided; keep small PR descriptions to a few sentences. Omit successful checks covered by CI or required by AGENTS.md; report failures. Keep accurate titles/descriptions unchanged.
- Use base branches for PR stacks. Omit stack relationships and merge order from titles/descriptions.
