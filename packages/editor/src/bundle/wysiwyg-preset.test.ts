import type {Node, NodeSpec} from 'prosemirror-model';
import {
    EditorState,
    NodeSelection,
    type Selection,
    TextSelection,
    type Transaction,
} from 'prosemirror-state';
import {EditorView} from 'prosemirror-view';
import {describe, expect, it, vi} from 'vitest';

import {type ExtensionAuto, ExtensionsManager} from '../core';
import {bindActions} from '../core/utils/actions';
import {LoggerFacet} from '../core/utils/logger';
import {Math} from '../extensions/additional/Math';
import {Mermaid} from '../extensions/additional/Mermaid';
import {QuoteLink} from '../extensions/additional/QuoteLink';
import {QuoteLinkAttr, quoteLinkType} from '../extensions/additional/QuoteLink/QuoteLinkSpecs';
import {YfmHtmlBlock} from '../extensions/additional/YfmHtmlBlock';
import {GapCursorSelection} from '../extensions/behavior/Cursor/GapCursorSelection';
import {Logger2} from '../logger';
import {ReactRenderStorage} from '../modules/react-renderer';
import {DirectiveSyntaxContext} from '../utils/directive';

import {BundlePreset} from './wysiwyg-preset';

const restrictedNodes: Record<string, NodeSpec> = {
    box: {group: 'block', content: 'line+', isolating: true, toDOM: () => ['div', 0]},
    line: {content: 'text*', marks: '', toDOM: () => ['p', 0]},
    note: {
        group: 'block',
        content: 'paragraph+',
        isolating: true,
        marks: 'strong',
        toDOM: () => ['div', 0],
    },
    title: {group: 'block', content: 'text*', isolating: true, marks: '', toDOM: () => ['h2', 0]},
    formula: {group: 'block', content: 'text | math_inline', toDOM: () => ['p', 0]},
    picture: {group: 'block', content: 'image? text*', toDOM: () => ['p', 0]},
};

const Restricted: ExtensionAuto = (builder) => {
    for (const [name, spec] of Object.entries(restrictedNodes)) {
        builder
            .addNodeSpec(name, () => spec)
            .addMarkdownTokenParserSpec(name, () => ({name, type: 'block'}))
            .addNodeSerializerSpec(name, () => () => {});
    }
};

const {
    schema,
    plugins: extensionPlugins,
    rawActions,
    markupParser,
} = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BundlePreset, {
                preset: 'full',
                reactRenderer: new ReactRenderStorage(),
                directiveSyntax: new DirectiveSyntaxContext(undefined),
                searchPanel: false,
            })
            .use(Math, {loadRuntimeScript: () => {}})
            .use(Mermaid, {loadRuntimeScript: () => {}})
            .use(YfmHtmlBlock, {})
            .use(QuoteLink)
            .use(Restricted),
}).build();
const plugins = [LoggerFacet.of(new Logger2()), ...extensionPlugins];

const enabledActions = (container: string, textblock: string) => {
    const {nodes} = schema;
    const doc = nodes.doc.create(null, [
        nodes[container].create(null, nodes[textblock].create(null, schema.text('ab'))),
    ]);
    const view = new EditorView(document.createElement('div'), {
        state: EditorState.create({doc, plugins, selection: TextSelection.create(doc, 3)}),
    });
    const actions = bindActions(rawActions)(view);
    const enabled = Object.keys(actions).filter((name) => actions[name].isEnable());
    view.destroy();
    return enabled;
};

const createView = (doc: Node, selection: Selection) => {
    const state = EditorState.create({doc, plugins, selection});
    const view = new EditorView(document.createElement('div'), {state});
    const transactions: Transaction[] = [];
    vi.spyOn(view, 'dispatch').mockImplementation((tr) => transactions.push(tr));
    return {state, view, transactions};
};

const runAction = (
    doc: Node,
    name: string,
    attrs: Record<string, unknown> = {},
    selection: Selection = TextSelection.create(doc, 2),
) => {
    const {state, view, transactions} = createView(doc, selection);
    const action = bindActions(rawActions)(view)[name];
    const enabled = action.isEnable();
    action.run(attrs);
    view.destroy();
    return {
        enabled,
        dispatched: transactions.length,
        state: transactions.reduce((next, tr) => next.apply(tr), state),
    };
};

const pressKey = (doc: Node, init: KeyboardEventInit) => {
    const {view, transactions} = createView(doc, TextSelection.create(doc, 2));
    const event = new KeyboardEvent('keydown', init);
    view.someProp('handleKeyDown', (handle) => handle(view, event));
    view.destroy();
    return transactions.length;
};

const {nodes, marks} = schema;
const href = 'https://example.com';
const src = 'https://example.com/image.png';
const video = {service: 'youtube', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'};
const linkKey = {key: 'k', ctrlKey: true};
const quoteKey = {key: '.', ctrlKey: true, shiftKey: true};

/** A cursor after the first character of `text`. */
const cursorIn = (doc: Node, text: string) => {
    let pos = -1;
    doc.descendants((node, offset) => {
        const index = node.isText ? (node.text ?? '').indexOf(text) : -1;
        if (pos < 0 && index >= 0) pos = offset + index + 1;
        return pos < 0;
    });
    return TextSelection.create(doc, pos);
};

const textblock = (type: string, text = 'ab') =>
    nodes.doc.create(null, nodes[type].create(null, schema.text(text)));

const betweenRules = () =>
    nodes.doc.create(null, [nodes.horizontal_rule.create(), nodes.horizontal_rule.create()]);

const documentActions = [
    'addEmptyDefaultTextblockToStartOfDocument',
    'addEmptyDefaultTextblockToEndOfDocument',
];

describe('BundlePreset actions', () => {
    it('should disable the actions whose node or mark the schema does not allow at the cursor', () => {
        expect(enabledActions('box', 'line')).toEqual(documentActions);
    });

    it('should remove a mark inside a node that lists other marks', () => {
        const doc = nodes.doc.create(
            null,
            nodes.note.create(
                null,
                nodes.paragraph.create(null, schema.text('ab', [marks.em.create()])),
            ),
        );
        const {enabled, state} = runAction(doc, 'italic', {}, TextSelection.create(doc, 2, 4));
        expect(enabled).toBe(true);
        expect(state.doc.toString()).toBe('doc(note(paragraph("ab")))');
    });

    it.each([
        'createYfmTable',
        'toCodeBlock',
        'toH2',
        'toParagraph',
        'toMathBlock',
        'toBulletList',
        'quote',
        'quoteLink',
        'link',
        'addLink',
        'addImage',
        'addImageWidget',
        'video',
        'addFile',
        'openEmojiSuggest',
        'addMathInline',
    ])('should neither enable nor run %s in a node without children and marks', (name) => {
        const {enabled, dispatched} = runAction(textblock('title'), name, {
            href,
            text: 'LINK',
            src,
            ...video,
        });
        expect({enabled, dispatched}).toEqual({enabled: false, dispatched: 0});
    });

    it.each([
        ['link form', linkKey],
        ['quote', quoteKey],
    ])('should run the %s hotkey only where the schema allows its result', (_name, init) => {
        expect(pressKey(textblock('title'), init)).toBe(0);
        expect(pressKey(textblock('paragraph'), init)).toBeGreaterThan(0);
    });

    it.each(['quoteLink', 'addLinkToQuoteLink'])(
        'should neither enable nor run %s in a code block',
        (name) => {
            const {enabled, dispatched} = runAction(textblock('code_block'), name);
            expect({enabled, dispatched}).toEqual({enabled: false, dispatched: 0});
        },
    );

    it('should split a paragraph with a table', () => {
        const {enabled, state} = runAction(textblock('paragraph'), 'createYfmTable');
        expect(enabled).toBe(true);
        expect(state.doc.toString()).toBe(
            'doc(paragraph("a"), yfm_table(yfm_tbody(yfm_tr(yfm_td(paragraph), yfm_td(paragraph)), yfm_tr(yfm_td(paragraph), yfm_td(paragraph)))), paragraph("b"))',
        );
    });

    it('should neither enable nor run quoteLink in a code block of a quote link', () => {
        const code = nodes.code_block.create(null, schema.text('ab'));
        const quote = quoteLinkType(schema).create({[QuoteLinkAttr.Cite]: href}, code);
        const doc = nodes.doc.create(null, quote);
        const {enabled, dispatched} = runAction(doc, 'quoteLink', {}, cursorIn(doc, 'ab'));
        expect({enabled, dispatched}).toEqual({enabled: false, dispatched: 0});
    });

    it.each([
        {
            action: 'quote',
            block: 'a Markdown table',
            markup: '| a | b |\n| --- | --- |\n| c | d |',
            text: 'a',
            wrapper: nodes.blockquote,
        },
        {
            action: 'quoteLink',
            block: 'YFM tabs',
            markup: '{% list tabs %}\n\n- Tab\n\n  Text\n\n{% endlist %}',
            text: 'Tab',
            wrapper: quoteLinkType(schema),
        },
    ])(
        'should run $action around selected $block and not at a cursor in its cell or title',
        ({action, markup, text, wrapper}) => {
            const doc = markupParser.parse(markup);
            const atCursor = runAction(doc, action, {}, cursorIn(doc, text));
            expect({enabled: atCursor.enabled, dispatched: atCursor.dispatched}).toEqual({
                enabled: false,
                dispatched: 0,
            });

            const {enabled, state} = runAction(doc, action, {}, NodeSelection.create(doc, 0));
            expect(enabled).toBe(true);
            expect(state.doc.childCount).toBe(1);
            expect(state.doc.firstChild?.type).toBe(wrapper);
            expect(state.doc.firstChild?.firstChild?.eq(doc.firstChild!)).toBe(true);
        },
    );

    it('should insert a link with its text into a paragraph', () => {
        const {enabled, state} = runAction(textblock('paragraph'), 'link', {href, text: 'LINK'});
        expect(enabled).toBe(true);
        expect(state.doc.toString()).toBe('doc(paragraph("a", link("LINK"), "b"))');
        expect(state.doc.nodeAt(2)?.marks[0].attrs.href).toBe(href);
    });

    it('should link the paragraph text of a selection from the end of a code block', () => {
        const doc = nodes.doc.create(null, [
            nodes.code_block.create(null, schema.text('xy')),
            nodes.paragraph.create(null, schema.text('abc')),
        ]);
        const {enabled, state} = runAction(doc, 'link', {href}, TextSelection.create(doc, 3, 8));
        expect(enabled).toBe(true);
        expect(state.doc.toString()).toBe('doc(code_block("xy"), paragraph(link("abc")))');
    });

    it('should insert an image into a paragraph', () => {
        const {enabled, state} = runAction(textblock('paragraph'), 'addImage', {src});
        expect(enabled).toBe(true);
        expect(state.doc.toString()).toBe('doc(paragraph("a", image, "b"))');
    });

    it.each([
        ['addImage', {src}, 'image'],
        ['video', video, 'video'],
    ])('should run %s in a new paragraph between two horizontal rules', (name, attrs, node) => {
        const doc = betweenRules();
        const gap = new GapCursorSelection(doc.resolve(1));
        const {enabled, state} = runAction(doc, name, attrs, gap);
        expect(enabled).toBe(true);
        expect(state.doc.toString()).toBe(
            `doc(horizontal_rule, paragraph(${node}), horizontal_rule)`,
        );
    });

    it.each(['addFile', 'openEmojiSuggest'])(
        'should enable %s between two horizontal rules',
        (name) => {
            const doc = betweenRules();
            const gap = new GapCursorSelection(doc.resolve(1));
            expect(runAction(doc, name, {}, gap).enabled).toBe(true);
        },
    );

    it('should neither enable nor run an image insert that splits the text before it', () => {
        const {enabled, dispatched} = runAction(textblock('picture'), 'addImage', {src});
        expect({enabled, dispatched}).toEqual({enabled: false, dispatched: 0});
    });

    it('should put the selected text into an inline formula in place of the selection', () => {
        const doc = textblock('formula');
        const {enabled, state} = runAction(
            doc,
            'addMathInline',
            {},
            TextSelection.create(doc, 1, 3),
        );
        expect(enabled).toBe(true);
        expect(state.doc.toString()).toBe('doc(formula(math_inline("ab")))');
        expect(state.selection.$from.parent.type).toBe(nodes.math_inline);
    });
});
