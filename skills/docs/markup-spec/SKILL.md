---
name: markup-spec
description: Write or update a specification of an editor extension’s Markdown syntax and rendered HTML.
---

# Markup specification

Cover how Markdown input is recognized, interpreted and rendered as HTML. Apply this scope to the rules, examples and coverage totals. Exclude editor state, HTML import, clipboard behavior and serialization back to Markdown.

## Identify the renderer

Read the extension’s markdown-it plugins and tests that parse or render Markdown. Trace plugin registration and rendering tests to identify the markdown-it version, plugin order and options used for the examples. If you need the extension’s generated API page, run `pnpm --filter @markdown-editor/docs-gen generate:extensions` and read its *Markdown plugin* section in `tmp/docs-gen/stubs/`.

## Establish coverage before drafting

Trace which extension registers the syntax for each construct. Cover the requested extension’s own rules even when a construct can appear on its own. When a separately registered extension supplies syntax, keep the cases that show how the two interact. On the page, name the other extension, explain what the surrounding construct does with its input, and show what changes when optional syntax is disabled. Link its independent rules to an existing syntax specification, or, if none exists, to versioned documentation or tests that demonstrate them. Verify that the link reaches that material.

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

For added syntax, use the plugin’s specification or fixtures at the installed version. Use Markdown fixtures and parser branches to cover renderer options, limits and interactions, including constructs with no upstream examples.

List the rules and every in-scope reference case before selecting page examples. Keep the case number or test name, input and expected result. Run the inputs with the configured renderer and investigate each difference against the parser, renderer options or output format. Use the observed parse and rendered output when it differs from the reference.

## Write the page

Create or update `docs/spec-<name>.md`. Start with `##### Spec / <Name>` on line one and `# <Name> Spec` on line two. End the page with the last syntax rule or example. When updating an existing page, move any coverage summary into the verification report.

Use declarative sentences in the opening, rules and example descriptions. Make the input or construct the subject: “A line of three asterisks forms a thematic break.” Replace directions to the reader with what Markdown recognizes, under which conditions, and how the reading changes if a condition fails.

Open each construct’s section with the same kind of explanation as its versioned reference. Read the opening prose: does it define a recognition condition, name the parts, build on a related construct, or start with a familiar convention and show where it becomes ambiguous? Follow that sequence in your own words. For an ambiguity, show the input and the choice it leaves open before defining the terms that resolve it.

When only code and fixtures are available, check whether the construct reuses an existing Markdown form. If it does, name the shared parts in reading order and explain how their contents are read, including any difference from the familiar form. Make the first numbered example a typical complete use of the new form. Pair it with the familiar form when the same content makes the difference visible. Show unusual spellings and failed matches in later examples. If the construct has no such counterpart, start with its recognition condition.

Use one `##` chapter per construct (block, mark or attribute group). Define each term in bold at first use and link later uses to its definition. Use the reference’s term for the same concept. Without a reference, name the unit the rule actually tests (character, text, line or block) and define it by its role in the parse. If the rule tests only part of a larger unit, identify that part and state what qualifies it. Reserve `###` headings for independently defined constructs or attributes. Use the present tense and plain English (A2–B1). Give matching conditions before precedence and cite reference rule numbers when available.

When delimiters enclose several parts, say what they enclose and name each part by its own role. Use each name for the same part from the opening paragraph onward. Check the distinction with an input that changes or omits just one part.

Give a block’s complete recognition rule before the first numbered example. Choose the order by what the block contains:

- For a container whose contents are parsed as blocks, define its marker first. Then give short named rules in order: how marking existing blocks puts them inside the container and which structure is preserved, when a continuation may omit part of the marker, and what separates adjacent containers. Include only applicable rules. Define the kind of content eligible for an exception where the exception is stated.
- For a block with a literal body, define the opening and any parts on its line. When introducing the body, state what closes it before explaining transformations such as indentation removal. Cover missing or invalid boundaries and where parsing resumes before describing how the body is interpreted.

Keep examples of the same block in one continuous sequence. Between examples, use a short sentence naming the condition that changes and its consequence. For inline constructs, follow each rule with its example and variants.

When syntax accepts metadata, distinguish what the grammar requires, what renderers commonly do, and what this renderer actually emits. If the reference leaves a choice to implementations, say so explicitly. A single renderer establishes only its own behavior. Describe a block’s boundaries, including where parsing resumes, before explaining how its content or metadata renders. Mention an option during recognition only if it changes which input matches.

Leave headings unnumbered. The build assigns numbers and anchors. Link to rule headings by their generated IDs. If headings produce the same ID, give one an explicit ID such as `### Width {#block-image-width}` and link to that ID.

## Choose examples

- Give each distinct rule and verified difference a minimal numbered example of your own. Group inputs to show an interaction or a comparison called for by this skill. Link to the enclosing section and name the rule in prose because example numbers change.
- When an input has two plausible parses, trace the competing rules in the parser. State which match wins, what input it consumes, and where parsing resumes if the match fails. Use a minimal example that distinguishes the parses and a nearby input where the outcome changes (for example, by escaping a delimiter or moving it inside another construct).
- For an attribute with a finite set of values, verify the rendered result for every value, including every allowed combination of its parts. On the page, list the values or define how the parts combine. When only the emitted value changes, illustrate the rule with the first nondefault value in reference or fixture order (otherwise, declaration order). Give a separate example when a value changes how the input is parsed or rendered. Pair omission with the explicit default where one exists. Combine attributes only to show an interaction.
- Keep limits separate from accepted cases. Group limits of the same kind in one example.
- For block content, use separate examples for the applicable rules: all supported marks together, a nested link, and unsupported blocks.

## Render and verify

1. Fence each example with 32 backticks and the opening info string `example`. Inside, put the Markdown first, a line containing only `.`, then the renderer’s HTML.
2. Use a temporary script in `tmp/` with the renderer configuration identified above. In both halves, `→` denotes a tab. Decode it before rendering the Markdown and encode output tabs as `→`. Copy the resulting HTML exactly. Rerun the script over every example and compare the stored HTML character for character.
3. Run `pnpm run ci:docs:build`. Open the generated page under `dist/docs/spec/` and verify that each example has a number and that every same-page fragment link resolves to a heading or numbered example.
4. Map each reference case to the sentence or linked rules that predict its result. Check each exception with two inputs that differ only in the deciding condition. Count a case as explained when the text predicts the observed outcome for both the construct and its interaction with surrounding syntax. If a reader still needs the parser to choose between two outputs, add the missing condition and verify the example again. Write the verification report to `tmp/spec-<name>-coverage.md`. Record the scope, reference and version, renderer version, plugin order and options there. Link cases to rules and explain differences. Report cases explained out of cases examined separately from HTML matches out of cases with reference HTML.
