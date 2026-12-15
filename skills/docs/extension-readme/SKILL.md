---
name: extension-readme
description: Write one editor extension README from the context supplied by `pnpm docs:readme`.
---

# Extension README

Use the generator's `## Context` block for the named extension. If it is missing, request that block before drafting. Treat repository files as read-only. Return the complete README as Markdown on stdout. The generator validates it and writes the file.

## Verify the sources

1. Read every file in `dir` (relative to the repository root), including specs and tests.
2. Trace registration from `packages/editor/src/bundle/wysiwyg-preset.ts` through the presets it uses in `packages/editor/src/presets/`. Identify whether the default configuration registers this extension and which options reach it.
3. Check the signature of `useMarkdownEditor` in `packages/editor/src/bundle/useMarkdownEditor.ts`. Follow imports from the extension to any external option types, actions or Markdown plugins it uses.

Use only facts established by these sources or the generated Extension API page in `page`.

## Write the README in this order

1. **Frontmatter.** Start with `---`, copy the field lines from the supplied `frontmatter` block verbatim and in order, then close with `---`.
2. **`## Description`.** Write one paragraph of one to three complete sentences in plain English (A2–B1), in the present tense. Name the node, mark, command or behavior the extension adds. If it parses and serializes Markdown syntax, give that syntax in backticks next. Add a required option or limitation only when needed. Leave API lists, action names and shortcuts on the generated page.
3. **`## Examples`.** Follow immediately with `### Connect`. Show setup with `useMarkdownEditor` from `@gravity-ui/markdown-editor`. Choose the setup from the registration trace:
   - If the default preset registers the extension, let the preset register it. Pass any options through the key the preset reads from `wysiwygConfig.extensionOptions`.
   - Otherwise, copy the supplied `import` line and register the extension once with `builder.use` in `wysiwygConfig.extensions`.
4. **Task examples.** After Connect, add up to three `###` sections for distinct tasks the sources demonstrate. Omit them if none qualify. Give each an imperative title, repeat the Connect setup, then show just the option change or action the title describes.

Each `###` section contains exactly one fenced `ts` block and nothing else. Write a complete module that compiles with `strict: true`, with all imports and without comments or placeholders. For setup, use the values the preset passes, or supply only required options if it passes none. Take example values from a preset, a test or `page`.
