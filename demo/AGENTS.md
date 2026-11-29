# AGENTS.md — demo

Visual (Playwright) tests of all packages live here. The root [`AGENTS.md`](../AGENTS.md) applies as well.

**Always run visual tests in Docker. Never run them locally.**

## Prerequisites

Before each visual test run, start the Podman machine:

```bash
podman machine start
```

> First-time setup (install Podman, init, configure resources) — see [`docs/how-to-add-visual-test.md#setup`](../docs/how-to-add-visual-test.md#setup).

## Commands

| Task | Command |
|------|---------|
| Run visual (Playwright) tests | `pnpm run playwright:docker` (in `demo/`) |
| Run specific test | `pnpm run playwright:docker --grep 'Test name'` |
| Update all snapshots | `pnpm run playwright:docker:update` |
| Update specific snapshot | `pnpm run playwright:docker:update --grep 'Test name'` |
| Update only failed snapshots | `pnpm run playwright:docker:update --last-failed` |
| Clear test cache | `pnpm run playwright:docker:clear` |
| Show test report | `pnpm run playwright:docker:report` |
| Run from root | `nx playwright:docker @markdown-editor/demo` |

For more details on filtering and updating snapshots see [`docs/how-to-add-visual-test.md`](../docs/how-to-add-visual-test.md).

## Never use

- `playwright` (local)
- `playwright:watch`
- `playwright:headed`

These run visual tests outside Docker and produce unreliable results.

## Screenshots

- A screenshot of editor content includes the toolbar.
- The viewport width and height fit the content, without empty space around it.
- A story fills the width of the page. A test that takes a screenshot passes the story the width of its content.
- A popup is captured in the real editor, in the test that opens it. A popup component mounted on its own misses changes in how the editor renders it.
- Each mode gets its own `test()`, without `for` loops. The test name carries the tag of the mode it checks, `@wysiwyg` or `@markup`; a test that switches modes carries both. The tag is part of the screenshot file name, so renaming a test renames its screenshots.
- Locators and actions for a block live in its class, not in the test file. A block of `packages/editor` has its class in `demo/tests/playwright/core/editor.ts`; a block of an extension package has its class and fixture in `demo/tests/playwright/core/extensions/<block>.ts`.
- Logic repeated across visual tests is a fixture in `demo/tests/playwright/core/`; a wait such as `wait.tooltipsHidden()` goes to `wait.ts`. A shared module that is not a fixture lives in `demo/tests/visual-tests/utils/`.

## Stories

The private [Editor in editor example](src/stories/editor-in-editor/EditorInEditor.tsx) keeps its mode-specific implementation beside its [stories](src/stories/editor-in-editor/EditorInEditor.stories.tsx). See the [root extension rules](../AGENTS.md#extensions) for the corresponding package layout.

- An editor story renders the editor inside `PlaygroundLayout`.
- Give each block a `demo/src/stories/<block>/` directory, even when the blocks share a package. Use `stories/examples/` for editor-wide scenarios or examples that combine blocks.
- Keep a block's stories in `<Name>.stories.tsx` as named exports. Each story takes `args.initial` from a ready-made Markdown sample in `content.ts`. Use `render` when a scenario needs its own example component.
- Create and configure the editor in `<Name>.tsx` so consumers can see which extensions and styles to load. Each example explicitly imports the plugin CSS for WYSIWYG. A standalone preview imports styles for the blocks it can display. Put toolbar settings shared by examples in `demo/src/defaults/`.
- An extension story builds its toolbars from the `commonmark` preset with empty hidden toolbars and adds the extension button as the last group of the main toolbars.

## Visual test files

- Keep all scenarios for a block in `demo/tests/visual-tests/<Name>.visual.test.tsx`. Call `composeStories()` there until another test file needs those stories, then share `<Name>.helpers.tsx`.
- Import ready-made Markdown from the story's `content.ts`, including short samples used only by a test. Keep `initial=""` inline. Build test-specific variations, such as repeated paragraphs or computed dimensions, in the test.
- Keep a block's `openSettings()` and its option locators in the block class. Extract a repeated sequence to `core/actions.ts` when the steps match in both scenarios. Leave individual Playwright calls in place. Measure in the block class, then assert the expected geometry in the test.
