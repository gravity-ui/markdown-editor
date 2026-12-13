---
name: markup-spec
description: Write or revise a Spec page for a Markdown extension, with CommonMark-style rules, verified Markdown-to-HTML examples, and editor serialization when requested.
---

# Markup specification

Use the [CommonMark Spec 0.31.2](https://spec.commonmark.org/0.31.2/) as a model for explaining rules. Derive the rules from the extension. See `docs/spec-about.md` for the site's conventions.

## Establish the behavior

Use the requested revision, or the current head of the pull request. Check the parser, renderer, tests and documentation together. Verify plugin order, options and resolved dependency versions. The *Markdown plugin* section of an Extension API page can help locate registrations. For saving, include the editor's parser and serializer.

For each observable difference, find the smallest inputs that produce it. Try changing one delimiter, space or value. Check shared rules wherever they apply. Use these cases to check coverage, including behavior the tests miss.

Describe supported syntax in the grammar. If the implementation accepts malformed input or loses information, verify it on the target version. Put significant exceptions in a versioned implementation note with a reproducing example. When updating a page, retest old exceptions and remove obsolete claims.

## Write the page

Write `docs/spec-<name>.md` in plain English and the present tense. Start with `##### Spec / <Name>` on the first line and `# <Name> Spec` on the second. Use `##` for chapters and `###` for sections. The site adds numbering, anchors and styles. Give duplicate headings distinct IDs such as `### Width {#image-width}`.

- **Introduction.** In *What is …?*, define the construct and show a complete use in a Markdown code block. In *About this document*, explain the columns and give the renderer, versions, plugin order and options needed to reproduce the output. [CommonMark §1.3](https://spec.commonmark.org/0.31.2/#about-this-document)
- **Preliminaries.** Define shared terms here and local terms at first use. Bold each term where defined. Link to its section when a later rule depends on it.
- **Constructs.** Describe the whole before its parts. State each rule beside the examples that explain it. Introduce a related example with just the condition that changed. Explain the reason when the result is surprising.
- **Writing Markdown.** When saving is in scope, show what the editor writes. Pair editor values or original Markdown with saved Markdown in a table. Reserve numbered examples for Markdown and HTML.

## State the rules

- **Recognition.** Give delimiters, order, spacing and case rules. Use “immediately followed by” for adjacency. Define optional parts even when they produce no output. Say what can occur inside, what separates items and where the construct ends. [CommonMark §6.3](https://spec.commonmark.org/0.31.2/#links)
- **Precedence.** When rules overlap, say which wins. Show how the remaining text is parsed when a match fails. Compare inputs with and without the competing delimiter or definition.
- **Contents.** Describe what is preserved, decoded, escaped or replaced and at which step. Distinguish parsed text from its spelling in HTML. Explain meaningful classes and data attributes. [CommonMark §6.1](https://spec.commonmark.org/0.31.2/#code-spans)
- **Limits and defaults.** Check missing, repeated and invalid parts where relevant. Give the actual result for each distinct outcome. Group values that follow the same rule. [CommonMark §4.2](https://spec.commonmark.org/0.31.2/#atx-headings)

## Verify the result

Use a fence of 32 backticks with the info string `example`. The first line containing only `.` separates Markdown from HTML. Refer to rules by section since example numbers change.

```````````````````````````````` example
→foo→bar
.
<pre><code>foo→bar
</code></pre>
````````````````````````````````

Here the first tab indents the code block and the second remains in its contents. Explain `→` on pages that use it. Reserve it for tabs in examples. [CommonMark §2.2](https://spec.commonmark.org/0.31.2/#tabs)

1. Render each example as a complete document with the stated plugins. Restore `→` to U+0009 before rendering. Replace tabs in the output with `→` and compare the HTML exactly, including whitespace and escapes. Check each explanation against the result.
2. For saving, parse the complete input with the editor, serialize it, compare the exact Markdown and reopen it. Include surrounding text and neighboring constructs where boundaries matter. Compare document structure, text and attributes. Explain normalization and show the input, saved form and reopened result for any loss.
3. Run `pnpm run ci:docs:build`. Check both columns, saved Markdown tables and internal links in `dist/docs/spec/<title-slug>.html`. The title `Spec / Page Constructor` gives `spec/page-constructor.html`.
