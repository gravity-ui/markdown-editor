// ::- A specification for serializing a ProseMirror document as
// Markdown/CommonMark text.
import {Fragment, type Mark, type Node} from 'prosemirror-model';
import unicodePunctuation from 'uc.micro/categories/P/regex.js';

import {isEmptyString} from 'src/utils/nodes';

export interface SerializerNodeToken {
    (state: MarkdownSerializerState, node: Node, parent: Node, index: number): void;
}

export interface SerializerMarkToken {
    open:
        | string
        | ((state: MarkdownSerializerState, mark: Mark, parent: Node, index: number) => string);
    close:
        | string
        | ((state: MarkdownSerializerState, mark: Mark, parent: Node, index: number) => string);
    mixable?: boolean;
    expelEnclosingWhitespace?: boolean;
    escape?: boolean;
}

/** Options for SerializerState.renderInline. */
export interface RenderInlineOptions {
    atBlockStart?: boolean;
    /** Replace raw line endings in text nodes. Break nodes are unchanged. */
    textLineBreaks?: 'preserve' | 'space';
    /** Escape indentation that could start a code block. */
    escapeLeadingIndent?: boolean;
    /** Escape `|` in the raw content of marks with `escape: false`, such as inline code. Use in GFM table cells. Nested calls inherit it. */
    escapeRawPipes?: boolean;
}

interface SerializerOptions {
    tightLists?: boolean;
    escapeExtraCharacters?: RegExp;
    strict?: boolean;
    commonEscape?: RegExp;
    startOfLineEscape?: RegExp;
    escape?: boolean; // Added to fix types
}

function regexpEqual(a?: RegExp, b?: RegExp): boolean {
    if (a === b) return true;
    if (!a || !b) return false;
    return a.source === b.source && a.flags === b.flags;
}

interface TopLevelNodeCacheEntry {
    prevClosedTypeName: string;
    output: string;
    closed: 'node' | false;
}

function optionsEqual(a: Partial<SerializerOptions>, b: Partial<SerializerOptions>): boolean {
    return (
        a.tightLists === b.tightLists &&
        a.strict === b.strict &&
        a.escape === b.escape &&
        regexpEqual(a.commonEscape, b.commonEscape) &&
        regexpEqual(a.startOfLineEscape, b.startOfLineEscape) &&
        regexpEqual(a.escapeExtraCharacters, b.escapeExtraCharacters)
    );
}

const blankMark: SerializerMarkToken = {open: '', close: '', mixable: true};

interface MarkMap {
    [markName: string]: SerializerMarkToken;
}

interface NodeMap {
    [nodeName: string]: SerializerNodeToken;
}

export class MarkdownSerializer {
    private readonly nodes: NodeMap;
    private readonly marks: MarkMap;
    private readonly dynamicModifier?: MarkdownSerializerDynamicModifier;

    private _lastNode: Node | null = null;
    private _lastOptions: Partial<SerializerOptions> = {};
    private _lastResult = '';
    private _topLevelNodeCache = new WeakMap<Node, TopLevelNodeCacheEntry>();

    // :: (Object<(state: MarkdownSerializerState, node: Node, parent: Node, index: number)>, Object)
    // Construct a serializer with the given configuration. The `nodes`
    // object should map node names in a given schema to function that
    // take a serializer state and such a node, and serialize the node.
    //
    // The `marks` object should hold objects with `open` and `close`
    // properties, which hold the strings that should appear before and
    // after a piece of text marked that way, either directly or as a
    // function that takes a serializer state and a mark, and returns a
    // string. `open` and `close` can also be functions, which will be
    // called as
    //
    //     (state: MarkdownSerializerState, mark: Mark,
    //      parent: Fragment, index: number) → string
    //
    // Where `parent` and `index` allow you to inspect the mark's
    // context to see which nodes it applies to.
    //
    // Mark information objects can also have a `mixable` property
    // which, when `true`, indicates that the order in which the mark's
    // opening and closing syntax appears relative to other mixable
    // marks can be varied. (For example, you can say `**a *b***` and
    // `*a **b***`, but not `` `a *b*` ``.)
    //
    // To disable character escaping in a mark, you can give it an
    // `escape` property of `false`. Such a mark has to have the highest
    // precedence (must always be the innermost mark).
    //
    // The `expelEnclosingWhitespace` mark property causes the
    // serializer to move enclosing whitespace from inside the marks to
    // outside the marks. This is necessary for emphasis marks as
    // CommonMark does not permit enclosing whitespace inside emphasis
    // marks, see: http://spec.commonmark.org/0.26/#example-330
    constructor(
        nodes: NodeMap,
        marks: MarkMap,
        dynamicModifier?: MarkdownSerializerDynamicModifier,
    ) {
        // :: Object<(MarkdownSerializerState, Node)> The node serializer
        // functions for this serializer.
        this.nodes = nodes;
        // :: Object The mark serializer info.
        this.marks = marks;

        this.dynamicModifier = dynamicModifier;
    }

    // :: (Node, ?Object) → string
    // Serialize the content of the given node to
    // [CommonMark](http://commonmark.org/).
    serialize(content: Node, options: Partial<SerializerOptions> = {}): string {
        if (
            this._lastNode === content &&
            (this._lastOptions === options || optionsEqual(this._lastOptions, options))
        ) {
            return this._lastResult;
        }

        // Invalidate top-level node cache when options change
        if (this._lastOptions !== options && !optionsEqual(this._lastOptions, options)) {
            this._topLevelNodeCache = new WeakMap();
        }

        const state = new MarkdownSerializerState(
            this.nodes,
            this.marks,
            options,
            this.dynamicModifier,
            this._topLevelNodeCache,
        );
        state.renderTopLevelContent(content);

        this._lastNode = content;
        this._lastOptions = options;
        this._lastResult = state.out;

        return state.out;
    }

    clearCache(): void {
        this._lastNode = null;
        this._lastOptions = {};
        this._lastResult = '';
        this._topLevelNodeCache = new WeakMap();
    }

    // for tests (implements SerializerTests interface)
    containsNode(nodeName: string): boolean {
        return nodeName in this.nodes;
    }

    // for tests (implements SerializerTests interface)
    containsMark(markName: string): boolean {
        return markName in this.marks;
    }
}

// ::- This is an object used to track state and expose
// methods related to markdown serialization. Instances are passed to
// node and mark serialization methods (see `toMarkdown`).
// prettier-ignore
export class MarkdownSerializerState {
    out: string;
    inTightList: boolean;
    noAutoBlank: boolean;
    isAutolink: boolean | undefined;
    atBlockStart: boolean;
    escapeWhitespace: boolean;
    escapeCharacters?: string[];

    private escapeLeadingSpace = false;
    private escapeRawPipes = false;
    private readonly nodes: NodeMap;
    private readonly marks: MarkMap;
    private readonly options: SerializerOptions;
    private delim: string;
    private closed: Node | false;
    private readonly dynamicModifier?: MarkdownSerializerDynamicModifier;
    private readonly topLevelNodeCache?: WeakMap<Node, TopLevelNodeCacheEntry>;

    constructor(nodes: NodeMap, marks: MarkMap, options: Partial<SerializerOptions> = {}, dynamicModifier?: MarkdownSerializerDynamicModifier, topLevelNodeCache?: WeakMap<Node, TopLevelNodeCacheEntry>) {
        this.nodes = nodes;
        this.marks = marks;
        this.delim = this.out = '';
        this.closed = false;
        this.inTightList = false;
        this.noAutoBlank = false;
        this.isAutolink = undefined;
        this.atBlockStart = false;
        this.escapeWhitespace = false;
        // :: Object
        // The options passed to the serializer.
        //   tightLists:: ?bool
        //   Whether to render lists in a tight style. This can be overridden
        //   on a node level by specifying a tight attribute on the node.
        //   Defaults to false.
        this.options = {...options};
        this.dynamicModifier = dynamicModifier;
        this.topLevelNodeCache = topLevelNodeCache;
        if (typeof this.options.tightLists === 'undefined') { this.options.tightLists = false }
    }

    setNoAutoBlank() {
        this.noAutoBlank = true;
    }

    unsetNoAutoBlank() {
        this.noAutoBlank = false;
    }

    flushClose(size?: number | null) {
        if (this.closed) {
            if (!this.atBlank() && !this.noAutoBlank) this.out += '\n';
            if (size === null || size === undefined) size = 2;
            if (size > 1) {
                let delimMin = this.delim;
                const trim = /\s+$/.exec(delimMin);
                if (trim) delimMin = delimMin.slice(0, delimMin.length - trim[0].length);

                if (!this.noAutoBlank) {
                    for (let i = 1; i < size; i++) { this.out += delimMin + '\n' }
                }
            }
            this.closed = false;
        }
    }

    // :: (string, ?string, Node, ())
    // Render a block, prefixing each line with `delim`, and the first
    // line in `firstDelim`. `node` should be the node that is closed at
    // the end of the block, and `f` is a function that renders the
    // content of the block.
    wrapBlock(delim: string, firstDelim: string | null, node: Node, f: () => void) {
        const old = this.delim;
        this.write(firstDelim ?? delim);
        this.delim += delim;
        f();
        this.delim = old;
        this.closeBlock(node);
    }

    atBlank(): boolean {
        return /(^|\n)$/.test(this.out);
    }

    // :: ()
    // Ensure the current content ends with a newline.
    ensureNewLine() {
        if (!this.atBlank()) this.out += '\n';
    }

    // :: (?string)
    // Prepare the state for writing output (closing closed paragraphs,
    // adding delimiters, and so on), and then optionally add content
    // (unescaped) to the output.
    write(content?: string | null): void {
        this.flushClose();
        if (this.delim && this.atBlank()) { this.out += this.delim }
        if (content) this.out += content;
    }

    // :: (Node)
    // Close the block for the given node.
    closeBlock(node?: Node) {
        this.closed = node ?? false;
    }

    // :: (string, ?bool)
    // Add the given text to the document. When escape is not `false`,
    // it will be escaped.
    text(text: string, escape?: boolean) {
        const shouldEscape = escape !== false && this.options.escape !== false;
        const lines = text.split('\n');
        for (let i = 0; i < lines.length; i++) {
            const atLineStart = this.atBlockStart || (i === 0 && this.out.endsWith('\n'));
            this.write();
            // Escape ! before [ to prevent being parsed as image syntax
            if (escape === false && lines[i][0] === '[' && /(^|[^\\])!$/.test(this.out))
                this.out = this.out.slice(0, this.out.length - 1) + '\\!';
            let text = lines[i];
            if (shouldEscape) text = this.esc(text, atLineStart)
            if (this.escapeWhitespace) text = this.escWhitespace(text);
            if (this.escapeLeadingSpace && text) {
                this.escapeLeadingSpace = false;
                if (shouldEscape) text = text.replace(/^[ \t]/, char => char === ' ' ? '&#32;' : '&#9;');
            }
            this.out += text
            if (i != lines.length - 1) this.out += '\n';
        }
    }

    // :: (Node)
    // Render the given node as a block.
    render(node: Node, parent: Node, index: number) {
        if (typeof parent === 'number') {
            throw new Error('!');
        }

        const callback = this.nodes[node.type.name];
        if (callback) {
            if (this.dynamicModifier) {
                this.dynamicModifier.processNode(this, node, parent, index, callback);
            } else {
                callback(this, node, parent, index);
            }
        } else if (this.options.strict !== false) {
                throw new Error('Token type `' + node.type.name + '` not supported by Markdown renderer');
            } else if (!node.type.isLeaf) {
                if (node.type.inlineContent) this.renderInline(node);
                else this.renderContent(node);
                if (node.isBlock) this.closeBlock(node);
            }
    }

    // :: (Node)
    // Render the contents of `parent` as block nodes.
    renderContent(parent: Node) {
        parent.forEach((node, _, i) => this.render(node, parent, i));
    }

    // Render top-level children of `parent` with per-node caching.
    renderTopLevelContent(parent: Node) {
        const cache = this.topLevelNodeCache;
        if (!cache) {
            this.renderContent(parent);
            return;
        }

        parent.forEach((child, _, i) => {
            const prevClosedTypeName = this.closed ? this.closed.type.name : '';

            // Don't cache empty nodes — their output may depend on siblings
            // (e.g. empty paragraphs with preserveEmptyRows check isParentEmpty)
            if (isEmptyString(child)) {
                this.render(child, parent, i);
                return;
            }

            const cached = cache.get(child);

            if (cached && cached.prevClosedTypeName === prevClosedTypeName) {
                this.out += cached.output;
                this.closed = cached.closed === 'node' ? child : false;
            } else {
                const outBefore = this.out;
                this.render(child, parent, i);
                const output = this.out.slice(outBefore.length);
                const closed = this.closed ? 'node' as const : false;
                cache.set(child, {prevClosedTypeName, output, closed});
            }
        });
    }

    // Render the contents of `parent` as inline content.
    // TODO(major): Fix link marks around spaces: https://github.com/gravity-ui/markdown-editor/issues/1263.
    renderInline(parent: Node, options: boolean | RenderInlineOptions = true) {
        if (typeof options === 'object' && options.textLineBreaks === 'space') {
            parent = parent.copy(Fragment.fromArray(parent.content.content.map((child) => {
                if (!child.isText || !child.text) return child;
                const text = child.text.replace(/\r\n?|\n/g, ' ');
                return text === child.text ? child : parent.type.schema.text(text, child.marks);
            })));
        }
        const previousEscapeLeadingSpace = this.escapeLeadingSpace;
        const previousEscapeRawPipes = this.escapeRawPipes;
        // Nested inline content, such as a custom inline node, is written to the same table row.
        this.escapeRawPipes = previousEscapeRawPipes || (typeof options === 'object' && Boolean(options.escapeRawPipes));
        this.escapeLeadingSpace = typeof options === 'object' && Boolean(options.escapeLeadingIndent) && hasCodeBlockIndent(parent);
        this.atBlockStart = typeof options === 'boolean' ? options : options.atBlockStart ?? true;
        const inlineStart = this.out.length;
        const active: Mark[] = [];
        let trailing = '';
        let afterExpelledWhitespace = false;
        let afterWhitespace = false;
        const progress = (node: Node | null, _: any, index: number) => {
            let marks = node ? node.marks : [];
            const whitespaceOnly = node?.isText && !/\S/.test(node.text ?? '') &&
                marks.every(mark => this.getMark(mark.type.name).escape !== false);

            // Remove marks from breaks (hard_break or soft_break) that are the edge node inside
            // that mark to prevent parser edge cases with new lines just
            // before closing or after opening marks.
            if (node && node.type.spec.isBreak) {
                marks = marks.filter((m) => {
                    if (index === 0) return false;
                    if (index + 1 === parent.childCount) return false;
                    const prev = parent.child(index - 1);
                    const next = parent.child(index + 1);
                    return (
                        (m.isInSet(prev.marks) && (!prev.isText || /\S/.test(prev.text ?? ''))) &&
                        (m.isInSet(next.marks) && (!next.isText || /\S/.test(next.text ?? '')))
                    );
                });
            }

            const next = parent.maybeChild(index + 1);
            // Use stable Unicode punctuation for delimiter boundaries.
            const keepLinkedWhitespace = !active.length && node?.isText && /\s$/.test(node.text ?? '') &&
                (this.atBlockStart || trailing || isMarkdownWhitespaceOrPunctuation(this.out.slice(-1))) &&
                (!next || next.type.spec.isBreak) && !/[\r\n][^\S\r\n]*$/.test(node.text ?? '') &&
                marks.some(mark => !this.getMark(mark.type.name).expelEnclosingWhitespace) &&
                marks.every(mark => this.getMark(mark.type.name).mixable && this.getMark(mark.type.name).escape !== false);
            if (keepLinkedWhitespace) {
                marks = marks.filter(mark => this.getMark(mark.type.name).expelEnclosingWhitespace)
                    .concat(marks.filter(mark => !this.getMark(mark.type.name).expelEnclosingWhitespace));
            }

            const inner = marks.length && marks[marks.length - 1];
            const noEsc = inner && this.getMark(inner.type.name).escape === false;
            const len = marks.length - (noEsc ? 1 : 0);
            const continuingRawMarks = noEsc && len > 0 && next && !trailing && !next.type.spec.isBreak &&
                this.isMarkAhead(parent, index + 1, marks.slice(0, len), true);
            const canReorderRawMarks = noEsc && len > 0 && (!trailing || /[ \t\u00a0]$/.test(trailing)) && (!next || continuingRawMarks || (node?.isLeaf && !node.isText && !node.type.spec.isBreak));
            const closingBeforeText = next?.isText && /^[^\s\p{P}\p{S}]/u.test(next.text ?? '') &&
                active.some(mark => this.getMark(mark.type.name).expelEnclosingWhitespace &&
                    mark.isInSet(marks) && !mark.isInSet(next.marks));

            // Try to reorder 'mixable' marks, such as em and strong, which
            // in Markdown may be opened and closed in different order, so
            // that order of the marks for the token matches the order in
            // active.
            // eslint-disable-next-line  no-labels
            outer: for (let i = 0; i < len; i++) {
                const mark = marks[i];
                const info = this.getMark(mark.type.name);
                if (!info.mixable) break;
                // Keep closing marks inside link-like punctuation before text.
                if (closingBeforeText && !info.expelEnclosingWhitespace && !mark.isInSet(next.marks)) break;
                for (let j = 0; j < active.length; j++) {
                    const other = active[j];
                    if (!this.getMark(other.type.name).mixable) break;
                    if (mark.eq(other)) {
                        if (i > j) {
                            marks = marks.slice(0, j).concat(mark).concat(marks.slice(j, i)).concat(marks.slice(i + 1, len))
                        }
                        else if (j > i) {
                            if (canReorderRawMarks) j = Math.min(j, len);
                            marks = marks.slice(0, i).concat(marks.slice(i + 1, j)).concat(mark).concat(marks.slice(j, len))
                        }
                        // eslint-disable-next-line no-labels
                        continue outer;
                    }
                }
            }

            // Find the prefix of the mark set that didn't change
            let keep = 0;
            while (keep < Math.min(active.length, len) && marks[keep].eq(active[keep])) ++keep;

            const rawWhitespaceOnly = noEsc && len > 0 && node?.isText && !/\S/.test(node.text ?? '');
            const continuingCode = rawWhitespaceOnly && next?.isText && inner.isInSet(next.marks);
            // Code with backticks gets extra padding from its serializer.
            const keepLeadingCodeWhitespace = continuingCode || (noEsc && node?.isText && (/\S$|`/.test(node.text ?? '') || (closingBeforeText && keep < len && !this.getMark(marks[keep].type.name).expelEnclosingWhitespace && /^[^\r\n\u2028\u2029]*[ \t]$/.test(node.text ?? ''))));
            const keepRawWhitespace = rawWhitespaceOnly && continuingRawMarks;
            let leading = trailing;
            trailing = '';
            // If whitespace has to be expelled from the node, adjust
            // leading and trailing accordingly.
            if (node && node.isText && !keepRawWhitespace && !keepLinkedWhitespace && marks.some((mark) => {
                const info = this.getMark(mark.type.name);
                return info && info.expelEnclosingWhitespace && !active.some((m, i) => (keepLeadingCodeWhitespace || i < keep) && m.eq(mark));
            })) {
                const [_, lead, rest] = (noEsc ? /^(\s*)(.*)$/m : /^(\s*)([\s\S]*)$/).exec(node.text!)!;
                if (lead) {
                    leading += lead;
                    node = rest ? (node as any).withText(rest) : null;
                    if (!node) marks = active;
                }
            }

            const trimBeforeBreak = !noEsc && next?.type.spec.isBreak;
            // A closing inner link keeps spaces away from outer delimiters.
            const closesInnerLink = (markIndex: number) => !noEsc && (!next || next.type.spec.isBreak) &&
                /\S[ \t]+$/.test(node?.text ?? '') &&
                marks.slice(markIndex + 1).some((mark) => {
                    const info = this.getMark(mark.type.name);
                    return !info.expelEnclosingWhitespace && info.mixable && info.escape !== false &&
                        !(next && mark.isInSet(next.marks));
                });
            if (node && node.isText && !keepRawWhitespace && !keepLinkedWhitespace && marks.some((mark, i) => {
                const info = this.getMark(mark.type.name);
                return info && info.expelEnclosingWhitespace && !closesInnerLink(i) && (!this.isMarkAhead(parent, index + 1, marks.slice(0, i + 1), Boolean(noEsc && !rawWhitespaceOnly), !noEsc && /\S/.test(node?.text ?? '')) || (trimBeforeBreak && /[\r\n]/.test(node?.text ?? '')));
            })) {
                const whitespace = /^(.*?)(\s*)$/m.exec(node.text!)!;
                const [_, rest = '', trail] = noEsc || (whitespace[0].length === node.text!.length && !trimBeforeBreak)
                    ? whitespace
                    : /^([\s\S]*[\S\u2028\u2029])?([^\S\u2028\u2029]*)$/.exec(node.text!)!;
                if (trail) {
                    trailing = trimBeforeBreak ? trail.replace(/[\r\n][\s\S]*$/, '') : trail;
                    node = rest ? (node as any).withText(rest) : null;
                    if (!node) {
                        marks = active;
                        if (leading && !noEsc) keep = active.length;
                    }
                }
            }

            if (!node && !noEsc && !afterWhitespace) {
                while (keep > 0 && this.getMark(active[keep - 1].type.name).expelEnclosingWhitespace &&
                    !this.isMarkAhead(parent, index + 1, active.slice(0, keep), true, true)) --keep;
            }

            if (node?.type.spec.breakType === 'soft') {
                leading = leading.replace(/[ \t]+$/, '');
                if (this.out.endsWith('  ') && (keep === active.length || this.getMark(active[active.length - 1].type.name).expelEnclosingWhitespace)) {
                    let end = this.out.length;
                    while (end > inlineStart && /[ \t]/.test(this.out.charAt(end - 1))) --end;
                    this.out = this.out.slice(0, end);
                }
            }

            // Close the marks that need to be closed
            const codeWhitespace = noEsc && node?.isText && len === keep + 1 && !leading
                ? /^[ \t]+(?=\S)/.exec(node.text ?? '')?.[0]
                : undefined;
            const beforeClosing = codeWhitespace ? this.out.slice(-1) : '';
            let closedDelimiters = '';
            while (keep < active.length) {
                if (!node && index < parent.childCount && (
                    !active.slice(keep).some(mark => this.getMark(mark.type.name).expelEnclosingWhitespace) ||
                    this.isMarkAhead(parent, index + 1, active, afterExpelledWhitespace, !noEsc && !afterWhitespace)
                )) break;
                const delimiter = this.markString(active.pop()!, false, parent, index);
                closedDelimiters += delimiter;
                this.text(delimiter, false)
            }

            // Output any previously expelled trailing whitespace outside the marks
            if (leading) this.text(leading)

            // Open the marks that need to be opened
            if (node) {
                while (active.length < len) {
                    const add = marks[active.length];
                    active.push(add);
                    const delimiter = this.markString(add, true, parent, index);
                    // Separate closing bold and italic from new italic after a word.
                    if (codeWhitespace && active.length === keep + 1 &&
                        /^[\p{L}\p{N}]$/u.test(beforeClosing) && closedDelimiters === '***' && delimiter === '*') {
                        this.text(codeWhitespace);
                        node = (node as any).withText(node.text!.slice(codeWhitespace.length)) as Node;
                    }
                    this.text(delimiter, false);
                    this.atBlockStart = false;
                }

                // Render the node. Special case code marks, since their content
                // may not be escaped.
                if (noEsc && node.isText) {
                    // A GFM table cell ends at an unescaped `|`, even inside a code span.
                    const rawText = this.escapeRawPipes ? node.text?.replace(/\|/g, '\\|') : node.text;
                    this.text(this.markString(inner, true, parent, index) + rawText +
                      this.markString(inner, false, parent, index + 1), false);
                } else {
                    this.render(node, parent, index)
                }
                this.atBlockStart = false;
            }

            afterExpelledWhitespace = !node && Boolean(leading);
            afterWhitespace = Boolean(whitespaceOnly);

            // After the first non-empty text node is rendered, the end of output
            // is no longer at block start.
            //
            // FIXME: If a non-text node writes something to the output for this
            // block, the end of output is also no longer at block start. But how
            // can we detect that?
            if (node?.isText && node.nodeSize > 0) {
                this.atBlockStart = false;
            }
        };
        parent.forEach(progress);
        progress(null, null, parent.childCount);
        this.atBlockStart = false;
        this.escapeLeadingSpace = previousEscapeLeadingSpace;
        this.escapeRawPipes = previousEscapeRawPipes;
    }

    // :: (Node, string, (number) → string)
    // Render a node's content as a list. `delim` should be the extra
    // indentation added to all lines except the first in an item,
    // `firstDelim` is a function going from an item index to a
    // delimiter for the first line of the item.
    renderList(node: Node, delim: string, firstDelim: (index: number, firstDelimNode: Node) => string): void {
        if (this.closed && this.closed.type == node.type) { this.flushClose(3) } else if (this.inTightList) { this.flushClose(1) }

        const isTight = typeof node.attrs.tight !== 'undefined' ? node.attrs.tight : this.options.tightLists;
        const prevTight = this.inTightList;
        this.inTightList = isTight;
        node.forEach((child: any, _: any, i: any) => {
            if (i && isTight) this.flushClose(1);
            this.wrapBlock(delim, firstDelim(i, child), node, () => this.render(child, node, i))
        });
        this.inTightList = prevTight;
    }

    // :: (string, ?bool) → string
    // Escape the given string so that it can safely appear in Markdown
    // content. If `startOfLine` is true, also escape characters that
    // have special meaning only at the start of the line.
    esc(str: string, startOfLine = false) {
        // eslint-disable-next-line no-useless-escape
        const defaultEsc = /[`\^+*\\\|~\[\]\{\}<>\$]/g;
        const extraChars = this.escapeCharacters?.length ? this.escapeCharacters.map(c => '\\' + c).join('') : '';
        const escRegexp = this.options?.commonEscape ||
            // Compose the escape regexp from default, options, and extra characters
            new RegExp(defaultEsc.source + (extraChars ? `|[${extraChars}]` : ''), 'g');

        // TODO(major): Use CommonMark escaping for ATX headings and ordered lists.
        const startOfLineEscRegexp = this.options?.startOfLineEscape || /^[:#\-*+>]/;

        const escaper = new MarkdownTextEscaper(str, this.options.escapeExtraCharacters);
        escaper.escape(escRegexp);
        // Smart underscore: don't escape _ between word characters (e.g. foo_bar)
        escaper.escape(/_/g, (_, offset, text) =>
            offset > 0 && offset < text.length - 1 && /\w/.test(text[offset - 1]) && /\w/.test(text[offset + 1])
                ? null
                : 0
        );
        if (startOfLine) {
            escaper.escape(startOfLineEscRegexp);
            escaper.escape(/^(\s*\d+)\./, match => match.length - 1);
            if (!this.options.startOfLineEscape) {
                escaper.escape(/^(\s*)(#{1,6})(\s|$)/, match => match.indexOf('#'));
            }
        }
        return escaper.result();
    }

    escWhitespace(str: string): string {
        return str.replace(/ /g, '\\ ');
    }

    /// @internal
    quote(str: string): string {
        const wrap = str.indexOf('"') == -1 ? '""' : str.indexOf("'") == -1 ? "''" : '()';
        return wrap[0] + str + wrap[1];
    }

    // :: (string, number) → string
    // Repeat the given string `n` times.
    repeat(str: string, n: number) {
        let out = '';
        for (let i = 0; i < n; i++) out += str;
        return out;
    }

    // :: (Mark, bool, string?) → string
    // Get the markdown string for a given opening or closing mark.
    markString(mark: Mark, open: boolean, parent: Node, index: number): string {
        const info = this.getMark(mark.type.name);
        const value = open ? info.open : info.close;
        return typeof value === 'string' ? value : value(this, mark, parent, index);
    }

    // :: (string) → { leading: ?string, trailing: ?string }
    // Get leading and trailing whitespace from a string. Values of
    // leading or trailing property of the return object will be undefined
    // if there is no match.
    getEnclosingWhitespace(text: string) {
        return {
            leading: (text.match(/^(\s+)/) || [])[0],
            trailing: (text.match(/(\s+)$/) || [])[0],
        };
    }

    private isMarkAhead(parent: Node, index: number, marks: readonly Mark[], allowReordering = false, skipWhitespace = false): boolean {
        for (;; index++) {
            if (index >= parent.childCount) return false;
            const next = parent.child(index);
            if (skipWhitespace && (next.type.spec.isBreak || (next.isText && !/\S/.test(next.text ?? '') && next.marks.every(mark => this.getMark(mark.type.name).escape !== false)))) {
                if (!marks.every(mark => (!next.type.spec.isBreak && allowReordering && this.getMark(mark.type.name).expelEnclosingWhitespace) || mark.isInSet(next.marks))) return false;
                continue;
            }
            if (!next.type.spec.isBreak) {
                if (next.marks.length < marks.length) return false;
                if (marks.every((mark, i) => mark.eq(next.marks[i]))) return true;
                if (!allowReordering) return false;
                let end = 0;
                while (end < next.marks.length && this.getMark(next.marks[end].type.name).mixable) ++end;
                const prefix = next.marks.slice(0, end);
                return marks.every(mark => this.getMark(mark.type.name).mixable && mark.isInSet(prefix));
            }
        }
    }

    // Get mark info by name, with fallback to blankMark when strict mode is off.
    private getMark(name: string): SerializerMarkToken {
        const info = this.marks[name];
        if (!info) {
            if (this.options.strict !== false)
                throw new Error(`Mark type \`${name}\` not supported by Markdown renderer`);
            return blankMark;
        }
        return info;
    }
}

export type SerializerProcessNode = (
    state: MarkdownSerializerState,
    node: Node,
    parent: Node,
    index: number,
    callback?: SerializerNodeToken,
) => void;

export interface SerializerNodeProcessor {
    processNode?: SerializerProcessNode[];
}

export interface MarkdownSerializerDynamicModifierConfig {
    [nodeType: string]: SerializerNodeProcessor;
}

/**
 * Class MarkdownSerializerDynamicModifier
 *
 * Provides a mechanism for dynamic modification of node serialization during conversion of ProseMirror nodes
 * to a markdown-like format. It allows sequential processing of nodes by applying a series of custom handlers:
 *
 *    - `processNode`: An array of handlers that process nodes sequentially, each modifying the output.
 *
 * Example:
 * ```ts
 * const serializerModifier = new MarkdownSerializerDynamicModifier({
 *     paragraph: {
 *         processNode: [
 *             (state, node, parent, index, callback) => {
 *                 // Custom modifications can be performed here.
 *                 callback(state, node, parent, index);
 *             },
 *         ],
 *     },
 * });
 * ```
 *
 * This class extends the functionality of a MarkdownSerializer for scenarios such as:
 * - Customizing the serialization output.
 * - Logging or modifying node content during serialization.
 */
export class MarkdownSerializerDynamicModifier {
    private nodeProcessors: Map<string, SerializerNodeProcessor>;

    constructor(config: MarkdownSerializerDynamicModifierConfig) {
        this.nodeProcessors = new Map(Object.entries(config));
    }

    processNode(
        state: MarkdownSerializerState,
        node: Node,
        parent: Node,
        index: number,
        callback: SerializerNodeToken,
    ): void {
        const nodeType = this.nodeProcessors.get(node.type.name);

        if (!nodeType || !nodeType.processNode || nodeType.processNode.length === 0) {
            callback(state, node, parent, index);
        } else {
            nodeType.processNode.forEach((process) => {
                process(state, node, parent, index, callback);
            });
        }
    }
}

class MarkdownTextEscaper {
    private text: string;
    private origins?: number[];
    private extraEscapePositions = new Set<number>();

    constructor(text: string, extraCharacters?: RegExp) {
        this.text = text;
        if (extraCharacters) {
            this.origins = Array.from({length: text.length + 1}, (_, index) => index);
            text.replace(extraCharacters, (match, ...args: unknown[]) => {
                this.extraEscapePositions.add(replacementOffset(args));
                return match;
            });
        }
    }

    escape(
        regexp: RegExp,
        position: (match: string, offset: number, text: string) => number | null = () => 0,
    ) {
        const insertions = this.origins ? new Set<number>() : undefined;
        this.text = this.text.replace(regexp, (match, ...args: unknown[]) => {
            const offset = replacementOffset(args);
            const relative = position(match, offset, this.text);
            if (relative === null) return match;
            insertions?.add(offset + relative);
            return match.slice(0, relative) + '\\' + match.slice(relative);
        });
        if (this.origins && insertions?.size) {
            this.origins = this.origins.flatMap((origin, index) =>
                insertions.has(index) ? [-1, origin] : [origin],
            );
        }
    }

    result() {
        if (!this.origins) return this.text;
        let result = '';
        this.origins.forEach((origin, index, origins) => {
            if (this.extraEscapePositions.has(origin) && origins[index - 1] !== -1) {
                result += '\\';
            }
            if (index < this.text.length) result += this.text[index];
        });
        return result;
    }
}

function replacementOffset(args: unknown[]): number {
    const hasNamedGroups = typeof args[args.length - 1] === 'object';
    return args[args.length - (hasNamedGroups ? 3 : 2)] as number;
}

function isMarkdownWhitespaceOrPunctuation(char: string): boolean {
    return /[\p{Zs}\t\n\v\f\r!-/:-@[-`{-~]/u.test(char) || unicodePunctuation.test(char);
}

function hasCodeBlockIndent(parent: Node): boolean {
    let columns = 0;
    let atStart = true;
    let hasContent: boolean | undefined;
    for (const child of parent.content.content) {
        if (child.type.spec.isBreak) {
            if (child.type.spec.breakType === 'soft') return false;
            atStart = false;
            continue;
        }
        if (!child.isText) return columns >= 4;
        const text = child.text ?? '';
        if (atStart) {
            if (/^[ \t]*[\r\n]/.test(text)) return false;
            const indent = text.match(/^[ \t]*/)?.[0] ?? '';
            for (const char of indent) columns += char === '\t' ? 4 - (columns % 4) : 1;
            atStart = indent.length === text.length;
        }
        if (/\S/.test(text)) return columns >= 4;
        if (columns >= 4 && hasNonMarkdownWhitespace(text)) {
            hasContent ??= hasContentBeforeBlankLine(parent);
            if (hasContent) return true;
        }
    }
    return false;
}

function hasContentBeforeBlankLine(parent: Node): boolean {
    let end = parent.childCount;
    const lastType = parent.lastChild?.type;
    for (let index = parent.childCount - 1; index >= 0; index--) {
        const child = parent.child(index);
        if (child.type !== lastType || !child.type.spec.isBreak) break;
        end--;
    }
    const text = parent.content.content
        .slice(0, end)
        .map((node) => {
            // Outer marks can remove whitespace-only code.
            const codeOnly = node.marks.length === 1 && node.marks[0].type.spec.code;
            if (node.isText && !codeOnly) return node.text ?? '';
            if (!node.type.spec.isBreak) return '\ufffc';
            return node.type.spec.breakType === 'hard' ? '\\\n' : '\n';
        })
        .join('');
    let afterLineBreak = false;
    for (let index = 0; index < text.length; index++) {
        const char = text[index];
        if (char.trim()) return true;
        if (char === ' ' || char === '\t') continue;
        const isLineBreak = char === '\r' || char === '\n';
        if (afterLineBreak && isLineBreak) return false;
        afterLineBreak = isLineBreak;
        if (char === '\r' && text[index + 1] === '\n') index++;
    }
    return false;
}

function hasNonMarkdownWhitespace(text: string): boolean {
    for (const char of text) {
        if (char !== ' ' && char !== '\t' && char !== '\r' && char !== '\n' && !char.trim())
            return true;
    }
    return false;
}
