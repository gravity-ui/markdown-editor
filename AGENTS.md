# AGENTS.md — gravity-ui/markdown-editor

Make only the changes the task requires. Record each out-of-scope finding in a short English comment next to the relevant code. Use `FIXME:` to describe what fails and when, or `TODO:` to state the next concrete change.

## Following existing code

Where this file says nothing, copy the closest existing example in the repository: folder structure, file names, names of variables, functions, types and constants, class structure, React components and hooks, styles and CSS class names, i18n keys, exports, tests, demo stories. Add a new kind of file only if the repository already has one like it.

## API and module boundaries

- Add public API only for a supported consumer use case. Check re-exports and inherited members; keep implementation-only helpers internal.
- Preserve public API compatibility, including types and runtime behavior, unless the task explicitly includes a breaking change. Missing repository callers do not prove that a public API is unused.
- Reuse existing extension and lifecycle mechanisms. Add wrappers or dependencies between modules only when needed for the task; keep unrelated refactoring out of the diff.
- Keep subscription setup and cleanup in the same lifecycle owner. Update state before emitting events that report its change; account for listeners that change it again.
- Implement library features, including accessibility support, in the library. Demo code configures and demonstrates them.

## Layers

The editor code has layers, from the bottom up:

1. ProseMirror and its re-exports in `pm/`.
2. Core in `core/`: the extension builder, the action registry, Markdown parsing and serialization.
3. Schema in `<Block>Specs/`: the `content` and `marks` of each node, the parser and the serializer.
4. Editing: commands, input rules, keymaps and plugins.
5. Actions added with `addAction()`: `isEnable`, `isActive` and `run`.
6. Interface: `toolbar/`, the command menu, selection tooltips, the extension sets in `presets/` and the editor in `bundle/`.

`utils/` serves every layer and imports none of them.

- A layer knows only the layers below it. A schema spec has no fields for actions, toolbars or menus. An action that is disabled where its node or mark does not fit reads the schema in its `isEnable`; the schema stays unchanged.
- What a block accepts is the `content` and `marks` of its spec.
- An input rule applies only where the schema allows its resulting node or mark at the cursor.
- Add a ProseMirror plugin only when the schema, a command, an action or an input rule cannot do the job. A reviewer asks the pull request author which of these levels was tried.

## Testing

**Always run visual (Playwright) tests in Docker. Never run them locally.** Their setup, commands and screenshot rules are in [`demo/AGENTS.md`](demo/AGENTS.md); read it before writing or running a visual test.

Unit tests use Vitest and run with `pnpm test` from the root. Import `describe`, `it`, `expect`, hooks, and `vi` explicitly from `vitest`; globals are disabled.

Test names (`it`, `test`, and parameterized cases) must start with `should `, followed by a base-form verb.

Check for regressions against the base revision in the areas affected by the change: behavior, public API, data, UI/accessibility, performance/resources, package compatibility, and security/privacy. Include disabled paths when a feature flag exists. Distinguish intended changes from regressions.

Keep tests small and focused on observable behavior, with minimal mocks and no duplicate cases. Prefer the least costly tests that reliably verify the behavior being changed. Use more expensive tests, such as visual tests, only when cheaper tests cannot provide the required coverage.

Type contract tests follow the same rules in every package:

- Store them in the package's `tests/types/` directory as `*.types.ts`.
- Discover all `*.types.ts` in that directory. For packages that publish ESM and CommonJS, check built-package contracts with TypeScript `NodeNext` under both `import` and `require` conditions.
- Check source API contracts with the package's `typecheck` command. Contracts that import the built package may use a separate TypeScript configuration and command, run after a fresh build as part of package tests and CI. This does not require a build in `typecheck`.
- Use explicit type assignments to check result types, methods, and overloads.
- Use `@ts-expect-error` for inputs or assignments that must be rejected. The check must fail if the expected error disappears.
- Keep each contract check in a small function or type alias. These files are checked without execution; runtime behavior belongs in Vitest tests.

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

Use this block layout under `packages/editor/src/wysiwyg/extensions/` or a standalone extension's `src/wysiwyg/extensions/`:

```
Block/
  Block.ts
  BlockSpecs/
    BlockSpecs.ts
    const.ts
  BlockNodeView/
    BlockNodeView.ts          # .tsx for a React node view
    BlockNodeView.scss
    components/
  commands/
    <command>.ts
  plugins/
    BlockPlugin/
      BlockPlugin.ts
```

- `Block.ts` holds the extension. Public entry points re-export from the defining files.
- `BlockSpecs/` holds the schema, the parser and the serializer; `const.ts` holds node and attribute names. Actions and their names belong to the main extension.
- Specs register a node with three calls: `addNodeSpec()`, `addMarkdownTokenParserSpec()` and `addNodeSerializerSpec()`; a mark with `addMarkSpec()`, `addMarkdownTokenParserSpec()` and `addMarkSerializerSpec()`. A NodeView or a mark view is registered in the main extension with `addNodeView()` or `addMarkView()`.
- A NodeView is a class in `BlockNodeView/`; its React components live in `components/`.
- Class names come from `cn`; element state is a modifier.
- CSS blocks and elements are kebab-case: `.g-md-some-block__some-element`. A NodeView block ends with `-nodeview`.
- A set of named constants is a plain object with `as const`.
- Each field of a public options type has a comment with its behavior and default.
- A markup command lives in its own file in `markup/commands/`. A command that inserts a block calls `replaceOrInsertAfter()` from `packages/editor/src/markup/utils/helpers.ts`. The standalone [markup command](examples/editor-example-extension/src/markup/commands/insertExample.ts) imports it from `@gravity-ui/markdown-editor/markup/utils` so its entry can load without WYSIWYG or CSS.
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
- For a new editor or viewer integration with a Diplodoc extension, use `yfm-<name>` in both the npm name and the directory.
- Examples: `packages/editor-banner-extension` and `packages/plugin-banner`.

## Package structure

When changing editor source layout, exports or imports from the editor, follow [the editor package rules](packages/editor/AGENTS.md).

Use the private [editor extension](examples/editor-example-extension) and [markdown-it plugin](examples/plugin-example) as references when adding a block. Copy the parts the block needs. Keep each mode independently importable. Only the combined entry composes both modes.

After building workspace dependencies, run `pnpm --filter @gravity-ui/markdown-editor-example-extension test:package` locally to check the built JavaScript and TypeScript entries.

Run the extracted package's own `test:package` against a fresh build. Check the public entry points in both module formats. Verify that `/markup` and `/wysiwyg` each load without importing code or styles specific to the other mode. Demo code that uses one mode imports that mode's entry.

Standalone editor extensions split code by mode:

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

Exports for standalone editor extensions:

| Export | Contents |
|--------|----------|
| `.` | Toolbars, WYSIWYG and markup entities |
| `./wysiwyg` | WYSIWYG entities only: extensions, toolbar items without `markup` |
| `./wysiwyg/specs` | WYSIWYG specs only: spec extensions, constants |
| `./wysiwyg/utils` | WYSIWYG utils, optional |
| `./markup` | Markup entities only: CodeMirror commands and extensions, toolbar items without `wysiwyg` |
| `./markup/utils` | Markup utils, optional |

## Extension packages

- Files: `package.json`, `README.md`, `LICENSE`, `tsconfig.json`, `gulpfile.mjs`, `vitest.config.mjs`, `.prettierignore`.
- `description`: `<Name> extension for @gravity-ui/markdown-editor`.
- The editor peer starts at the first version that provides all imported APIs and supports the same peer dependencies. Use `workspace:^<min> || ^<major>.0.0` when both the current and upcoming majors work, or `workspace:^<major>.0.0` when the extension requires the upcoming major.
- README: a requirements line, then `Installation` and `Usage` with the current API. For extracted extensions, add a short migration section linking to the guide in `docs/`. Put old-to-new imports, configuration changes and registration order in the guide.
- A new package starts at `0.0.0` in both its `package.json` and `.release-please/manifest.json`. Register it in `.release-please/config.json` with `initial-version`, in the `package` input of `.github/workflows/publish.yml` and in `eslint.config.mjs`.
- `initial-version` is `1.0.0` for a stable API and `0.1.0` while the API is expected to change.
- An extension moves out of the editor in one `feat!: move <Name> extension to its own package` pull request that also removes it and its toolbar items from the editor.

## Dependencies

- A package that published code imports at runtime goes to `dependencies`, unless the application provides it.
- A package that the application provides is a peer: React, UIKit, `@gravity-ui/components`, `markdown-it`, Diplodoc packages, and the editor or the viewer that an extension package extends.
- A third-party package used only by the demo goes to `devDependencies` of `demo/package.json`.
- A published workspace package used by the demo goes to `dependencies` of `demo/package.json`.

## Moving code

- A file moves to another package with `git mv`. `git diff --staged -M --stat` shows it as renamed, not as deleted and added.
- A moved file changes only where the move requires it; other edits go into a separate pull request, so git still detects the rename.
- Compare the extracted API with the base branch's public entry points, including per-mode toolbar items and option types. An export used only between source files stays internal.
- Preserve ProseMirror node names, groups and attributes, Markdown round trips and CSS classes supplied by Diplodoc. Move the relevant test cases with the code, including cases previously covered by shared editor tests.
- When extracting a documented extension, update [the docs generator's package list](infra/docs-gen/src/extension-pages/packages.mjs) and verify that the generated page imports it from its new public entry.

## Imports

- Outside `packages/editor`, a ProseMirror or CodeMirror module re-exported in `packages/editor/src/pm/` or `packages/editor/src/cm/` is imported from `@gravity-ui/markdown-editor/pm/*` or `@gravity-ui/markdown-editor/cm/*`.
- Outside `packages/editor`, an editor module missing from the public API is imported from `@gravity-ui/markdown-editor/_/…`, not copied.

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
