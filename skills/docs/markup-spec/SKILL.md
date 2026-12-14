---
name: markup-spec
description: Write or revise implementation-independent specifications for shared Markdown syntax and individual extensions, with CommonMark-style examples and optional rules for saving Markdown.
---

# Markup specification

The specification is the source of truth. Its rules and examples define the behavior expected of any implementation. Use the [CommonMark Spec 0.31.2](https://spec.commonmark.org/0.31.2/) as a model for explaining rules and `docs/spec-about.md` for the site's conventions.

## Draft and revise

**First draft.** Infer candidate rules from the code, tests and documentation at the requested revision or pull request head. Check the parser, renderer and, when relevant, the editor's serializer. For each rule, ask whether every implementation must follow it. Omit bugs, accidental limits and extra spellings a parser happens to accept.

**Revisions.** Start from the existing specification and the author's requested changes. Update rules, examples and tables together. Remove any example or table row that would settle a question the author deliberately leaves open. Preserve unrelated edits. Flag unresolved contradictions for the author. Never regenerate expected output from the implementation.

Write for someone implementing the language from the specification alone. Describe observable syntax, meaning and output. Keep source references, library and plugin names, versions, configuration, internal processing steps and bug reports out of the page.

## Separate shared syntax from meaning

Check the existing specifications for shared rules. Define common syntax once, including where a construct ends and what happens when a delimiter is missing. Illustrate each optional part with a real construct where its effect is visible.

Link to the shared rule with `[term](./spec-name.md#section)`. On the extension page, define required parts, meanings, defaults and exceptions. When splitting a page, move examples with their rules and check links in both directions.

Omit parts of the shared syntax that the extension ignores unless the language explicitly requires them. If a delimiter changes where the construct ends, show the effect on adjacent text or links in the reference HTML. Cover any escaping needed on saving in *Writing Markdown*.

## Write the page

Write `docs/spec-<name>.md` in plain English and the present tense. Start with `##### Spec / <Name>` on the first line and `# <Name> Spec` on the second. Use `##` for chapters and `###` for sections. The site adds numbering, anchors and styles. Give duplicate headings distinct IDs such as `### Width {#image-width}`.

- **Introduction.** In *What is …?*, define the construct and show a complete use in a Markdown code block. In *About this document*, explain that numbered examples pair Markdown with reference HTML and serve as conformance tests. State which details must match and which may vary. Explain any special notation without referring to column positions. [CommonMark §1.3](https://spec.commonmark.org/0.31.2/#about-this-document)
- **Preliminaries.** Define shared terms here and local terms at first use. Bold each term where defined. Link to its section when a later rule depends on it.
- **Constructs.** Describe the whole before its parts. State each rule beside the examples that illustrate it. Explain surprising results.
- **Writing Markdown.** If saving is in scope, give it a separate final chapter and link to it from *About this document*. Use a two-column table. Pair the complete source (*Markdown read*) with the exact result of saving it (*Markdown written*). If Markdown cannot express the starting state, describe the rule in prose.

## Choose examples

Illustrate each parsing rule with numbered examples. Show the complete Markdown input and the expected HTML as literal code. Include any surrounding text and definitions needed to reproduce the result. Use literal code in saving tables too. Omit visual previews, color swatches and descriptions of editor state from examples and tables.

Start with a simple case. Change one condition at a time and explain the effect. Keep unrelated names, values, spacing and surrounding text fixed.

In [CommonMark example 483](https://spec.commonmark.org/0.31.2/#example-483), `[link](/uri)` forms a link. In [example 511](https://spec.commonmark.org/0.31.2/#example-511), one space makes `[link] (/uri)` literal text.

Group parallel cases that illustrate one rule. Combine rules only to show how they interact. Apply the same principle to table rows.

## State the rules

- **Spelling.** Use lowercase for keywords, directive names, attribute names and predefined values unless the language specifies another spelling. Preserve user text. Discuss or vary case only when the author explicitly makes it part of the rule.
- **Recognition.** Give delimiters, order and spacing. Use “immediately followed by” for adjacency. Say what can occur inside, what separates items and where the construct ends. [CommonMark §6.3](https://spec.commonmark.org/0.31.2/#links)
- **Precedence.** When rules overlap, say which wins. Distinguish finding the end of a construct from interpreting its contents. Specify which escapes and character references apply inside it. Show what remains ordinary Markdown when a match fails.
- **Contents.** Describe what is preserved, decoded, escaped or replaced. Distinguish literal text from its spelling in HTML. [CommonMark §6.1](https://spec.commonmark.org/0.31.2/#code-spans)
- **Reference HTML.** Use the simplest HTML that preserves the distinctions made by the rules. Prefer standard elements and attributes. Where these do not suffice, define a short class name or a `data-*` attribute. Express each property once. Omit defaults when absence has the same meaning. Leave out project-specific names and wrappers used only for styling.
- **Limits and defaults.** Distinguish missing, empty, malformed, unknown and repeated values when their effects differ. For quoted values, cover delimiters and escapes. Include a numeric limit only when the language requires it. [CommonMark §4.2](https://spec.commonmark.org/0.31.2/#atx-headings)

## Verify the result

Use a fence of 32 backticks with the info string `example`. The first line containing only `.` separates Markdown from HTML. Refer to rules by section since example numbers change.

```````````````````````````````` example
→foo→bar
.
<pre><code>foo→bar
</code></pre>
````````````````````````````````

Here the first tab indents the code block and the second remains in its contents. In examples, reserve `→` for tabs. [CommonMark §2.2](https://spec.commonmark.org/0.31.2/#tabs)

1. Compare each variant with its base case. Undo unrelated changes and split independent tests. Check that each result, including any fallback, follows from the written rules alone.
2. Restore `→` to U+0009 and parse each example as a complete document. Render the result as reference HTML, using a test renderer if the display markup differs. Preserve all distinctions required by the rules. Replace tabs with `→` and compare the reference HTML exactly, including whitespace and escapes.
3. When saving is in scope, parse the source in each row, save the document and compare the Markdown exactly. Reopen it and check structure, text and attributes, allowing only the specified normalization. Test adjacent constructs with and without definitions that affect their boundaries.
4. Report discrepancies separately with the input, expected result and actual result. Keep reproduction details such as versions, options and plugin order in that report.
5. Run `pnpm run ci:docs:build`. Check the Markdown and HTML in each example, the tables and the internal links in `dist/docs/spec/<title-slug>.html`. The title `Spec / Page Constructor` gives `spec/page-constructor.html`.
