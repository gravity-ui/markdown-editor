##### Spec / About

# About the specifications

A specification defines the syntax and meaning of a Markdown extension. Its rules and examples apply to every implementation. The specifications follow the layout of the [CommonMark Spec](https://spec.commonmark.org/0.31.2/).

## Reading a specification

### Sections

The sections are numbered. Examples appear with the rules they illustrate. Related examples vary one condition at a time. _Preliminaries_ defines terms used throughout the specification. Other terms are defined where they first occur.

### Examples

Each numbered example pairs Markdown with **reference HTML**. The examples serve as conformance tests.

```````````````````````````````` example
Plain text
.
<p>Plain text</p>
````````````````````````````````

Reference HTML shows the structure and meaning of the Markdown. The section _About this document_ explains which details must match and which may vary. For instance, the examples omit wrappers used only for styling.

Each example has an anchor, such as `#example-1`. In examples, `→` denotes a tab.

When a specification covers saving, the tables in _Writing Markdown_ give the expected Markdown.

## Writing a specification

Write each rule so that a reader can determine the result from the specification alone. If an implementation disagrees with a rule, report the difference separately.

A specification is a page in `docs/` that starts with the line `##### Spec / <Name>`. An example is a fenced block with the info string `example`. It contains Markdown, a line with a single `.`, and HTML.

~~~markdown
```````````````````````````````` example
Plain text
.
<p>Plain text</p>
````````````````````````````````
~~~

The documentation build numbers the `##` and `###` headings and the examples and gives each of them an anchor. The anchor of a heading is its text in lowercase with other characters replaced by `-`, or the `{#anchor}` at the end of the heading.

The agent skill [`markup-spec`](https://github.com/gravity-ui/markdown-editor/blob/main/skills/docs/markup-spec/SKILL.md) writes the specification of an extension in this format.
