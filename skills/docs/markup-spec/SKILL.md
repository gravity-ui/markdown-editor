---
name: markup-spec
description: Write or update a specification of an editor extension’s Markdown syntax and rendered HTML.
---

# Markup specification

## Identify the renderer

Read the extension’s markdown-it plugins, ProseMirror specs, parser and serializer tokens, and tests. Trace plugin registration and rendering tests to identify the markdown-it version, plugin order and options used for the examples. If you need the extension’s generated API page, run `pnpm --filter @markdown-editor/docs-gen generate:extensions` and read its *Markdown plugin* section in `tmp/docs-gen/stubs/`.

## Establish coverage before drafting

For CommonMark syntax, scan every entry in the [CommonMark 0.31.2 corpus](https://spec.commonmark.org/0.31.2/spec.json). Take every example in the sections that define the construct, including rejected inputs. For Link, these sections are `Links`, `Link reference definitions` and `Autolinks`.

Select adjacent cases from the remaining sections. For Link, use this predicate on the original corpus fields. It includes rendered anchors and link syntax inside images, escapes or code.

```js
function isAdjacentLink({markdown, html}) {
    return html.includes('<a href=')
        || ['](', '][', ']:'].some(marker => markdown.includes(marker))
        || /<[A-Za-z][A-Za-z0-9.+-]{1,31}:|<[^<>\s@]+@[^<>\s@]+>/.test(markdown);
}
```

For other CommonMark constructs, parse each remaining input with the configured renderer. Include it if any token, including a nested child, has a type registered by the extension’s Markdown token parser.

Record the section names and the primary and adjacent example IDs separately, sorted by example number. Use exactly those IDs for the reference totals.

For added syntax, use the plugin’s specification or fixtures at the installed version. Use editor tests and parser branches to cover editor-specific options, limits and interactions, including constructs with no upstream examples.

List the rules and every in-scope reference case before selecting page examples. Keep the case number or test name, input and expected result. Run the inputs with the configured renderer and investigate each difference against the parser, renderer options or output format. Use the observed editor behavior when it differs from the reference.

## Write the page

Create or update `docs/spec-<name>.md`. Start with `##### Spec / <Name>` on line one and `# <Name> Spec` on line two. Use the site's [CommonMark Spec](https://spec.commonmark.org/0.31.2/) layout:

1. **`## Introduction`.** Under `### What is <construct>?`, give one paragraph and a complete syntax example in a `markdown` fence. Under `### About this document`, cite the reference and its version, state the scope, the renderer version, the plugins in registration order and their options. Explain the classes and `data-*` attributes the HTML contains.
2. **`## Preliminaries`.** Use the reference’s names for concepts with the same meaning. Define each once in bold. Link later uses to the section that defines it.
3. **One `##` chapter per construct** (block, mark or attribute group). Use a `###` heading for each attribute, rule or group of equivalent rules. Introduce definitions before matching conditions, then explain how competing matches are resolved. Cite the corresponding reference rule numbers when available. Write one rule per paragraph in plain English (A2–B1), in the present tense. Follow the rule with its main example, then variants, then inputs the rule rejects or changes.

Put editor-only behavior in a separate section when it changes how the markup is read or saved.

Leave headings unnumbered. The build assigns numbers and anchors. Link to rule headings by their generated IDs. If headings produce the same ID, give one an explicit ID such as `### Width {#block-image-width}` and link to that ID.

## Choose examples

- Cover every distinct rule and verified difference with a minimal example of your own. Give each independently testable outcome its own numbered example. Group inputs only to show an interaction or one of the comparisons listed below. Refer to the rule by heading because example numbers change.
- When an input has two plausible parses, trace the competing rules in the parser. State which match wins, what input it consumes, and where parsing resumes if the match fails. Use a minimal example that distinguishes the parses and a nearby input where the outcome changes (for example, by escaping a delimiter or moving it inside another construct).
- Show all supported values of an attribute as separate blocks in one example. For a default, pair the omitted attribute with its explicit default for each applicable block type. Combine different attributes only when they interact.
- Keep limits separate from accepted cases. Group limits of the same kind in one example.
- For block content, use separate examples for the applicable rules: all supported marks together, a nested link, and unsupported blocks.

## Render and verify

1. Fence each example with 32 backticks and the opening info string `example`. Inside, put the Markdown first, a line containing only `.`, then the renderer’s HTML.
2. Use a temporary script in `tmp/` with the renderer specified in *About this document*. In both halves, `→` denotes a tab. Decode it before rendering the Markdown and encode output tabs as `→`. Copy the resulting HTML exactly. Rerun the script over every example and compare the stored HTML character for character.
3. Run `pnpm run ci:docs:build`. Open the generated page under `dist/docs/spec/` and verify that each example has a number and that every same-page fragment link resolves to a heading or numbered example.
4. Map each reference case to the sentence or linked rules that predict its result. Check each exception with two inputs that differ only in the deciding condition. Count a case as explained when the text predicts the observed outcome for both the construct and its interaction with surrounding syntax. If a reader still needs the parser to choose between two outputs, add the missing condition and verify the example again. Finish with a coverage summary linking cases to rules and explaining differences. Report cases explained out of cases examined separately from HTML matches out of cases with reference HTML.
