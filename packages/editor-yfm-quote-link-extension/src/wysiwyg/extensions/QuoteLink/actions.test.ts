// @vitest-environment jsdom
import {ReactRenderStorage} from '@gravity-ui/markdown-editor/common/react-utils';
import type {Node, NodeSpec} from '@gravity-ui/markdown-editor/pm/model';
import {
    AllSelection,
    EditorState,
    NodeSelection,
    type Selection,
    TextSelection,
} from '@gravity-ui/markdown-editor/pm/state';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {
    type ExtensionAuto,
    ExtensionsManager,
    bindActions,
} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {
    BaseSchema,
    CodeBlock,
    HorizontalRule,
    Link,
    ReactRendererExtension,
    Table,
    WidgetDecoration,
    YfmCut,
    YfmNote,
    YfmTabs,
    widgetDecorationPluginKey,
} from '@gravity-ui/markdown-editor/wysiwyg/extensions';
import {assert, describe, expect, it, vi} from 'vitest';

import {QuoteLinkWidgetDescriptor} from './PlaceholderWidget/descriptor';
import {QuoteLink} from './QuoteLink';
import {QuoteLinkAttr, quoteLinkType} from './QuoteLinkSpecs/const';

const restrictedNodes: Record<string, NodeSpec> = {
    title: {group: 'block', content: 'text*', isolating: true, marks: '', toDOM: () => ['h2', 0]},
    box: {group: 'block', content: 'line+', isolating: true, toDOM: () => ['div', 0]},
    line: {content: 'text*', marks: '', toDOM: () => ['p', 0]},
};

const Restricted: ExtensionAuto = (builder) => {
    for (const [name, spec] of Object.entries(restrictedNodes)) {
        builder
            .addNodeSpec(name, () => spec)
            .addMarkdownTokenParserSpec(name, () => ({name, type: 'block'}))
            .addNodeSerializerSpec(name, () => () => {});
    }
};

const {schema, plugins, rawActions, markupParser} = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BaseSchema, {})
            .use(CodeBlock, {})
            .use(HorizontalRule)
            .use(Link, {})
            .use(ReactRendererExtension, new ReactRenderStorage())
            .use(Table)
            .use(WidgetDecoration)
            .use(YfmCut, {})
            .use(YfmNote, {})
            .use(YfmTabs)
            .use(QuoteLink)
            .use(Restricted),
}).build();
const {nodes} = schema;
const href = 'https://example.com';

function createView(doc: Node, selection: Selection) {
    return new EditorView(document.createElement('div'), {
        state: EditorState.create({doc, plugins, selection}),
    });
}

const runAction = (
    doc: Node,
    name: string,
    selection: Selection = TextSelection.create(doc, 2),
) => {
    const view = createView(doc, selection);
    let state = view.state;
    const dispatch = vi.spyOn(view, 'dispatch').mockImplementation((tr) => {
        state = state.apply(tr);
    });
    const action = bindActions(rawActions)(view)[name];
    const enabled = action.isEnable();
    action.run({});
    view.destroy();
    return {enabled, dispatched: dispatch.mock.calls.length, state};
};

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

const textblock = (type: string) =>
    nodes.doc.create(null, nodes[type].create(null, schema.text('ab')));

describe('QuoteLink action availability under schema constraints', () => {
    it.each(['quoteLink', 'addLinkToQuoteLink'] as const)(
        'should disable %s inside a box that only allows line nodes',
        (name) => {
            const line = nodes.line.create(null, schema.text('ab'));
            const doc = nodes.doc.create(null, nodes.box.create(null, line));
            const view = createView(doc, cursorIn(doc, 'ab'));
            try {
                expect(bindActions(rawActions)(view)[name].isEnable()).toBe(false);
            } finally {
                view.destroy();
            }
        },
    );

    it('should neither enable nor run quoteLink in a node without children and marks', () => {
        const {enabled, dispatched} = runAction(textblock('title'), 'quoteLink');
        expect({enabled, dispatched}).toEqual({enabled: false, dispatched: 0});
    });

    it.each(['quoteLink', 'addLinkToQuoteLink'])(
        'should neither enable nor run %s in a code block',
        (name) => {
            const {enabled, dispatched} = runAction(textblock('code_block'), name);
            expect({enabled, dispatched}).toEqual({enabled: false, dispatched: 0});
        },
    );

    it.each(['quoteLink', 'addLinkToQuoteLink'])(
        'should neither enable nor run %s in a code block of a quote link',
        (name) => {
            const code = nodes.code_block.create(null, schema.text('ab'));
            const quote = quoteLinkType(schema).create({[QuoteLinkAttr.Cite]: href}, code);
            const doc = nodes.doc.create(null, quote);
            const {enabled, dispatched} = runAction(doc, name, cursorIn(doc, 'ab'));
            expect({enabled, dispatched}).toEqual({enabled: false, dispatched: 0});
        },
    );

    it('should keep the quote source form closed in a Markdown table cell', () => {
        const doc = markupParser.parse('| a | b |\n| --- | --- |\n| c | d |');
        const {enabled, dispatched} = runAction(doc, 'addLinkToQuoteLink', cursorIn(doc, 'a'));
        expect({enabled, dispatched}).toEqual({enabled: false, dispatched: 0});
    });

    it.each([
        ['note', '{% note info "Title" %}\n\nBody\n\n{% endnote %}'],
        ['cut', '{% cut "Title" %}\n\nBody\n\n{% endcut %}'],
    ])('should save the quote source when the cursor is in a %s title', (_type, markup) => {
        const doc = markupParser.parse(markup);
        expectSavedQuoteSource(doc, cursorIn(doc, 'tle'));
    });

    it('should preserve a selected horizontal rule when saving the quote source', () => {
        const doc = nodes.doc.create(null, nodes.horizontal_rule.create());
        expectSavedQuoteSource(doc, NodeSelection.create(doc, 0));
    });

    it.each([
        ['tabs node', (doc: Node) => NodeSelection.create(doc, 0)],
        ['whole document', (doc: Node) => new AllSelection(doc)],
    ] as const)(
        'should save the quote source for a selected %s with only code in the panel',
        (_type, select) => {
            const doc = markupParser.parse(
                '{% list tabs %}\n\n- Tab\n\n  ```\n  x\n  ```\n\n{% endlist %}',
            );
            expect(doc.child(0).lastChild?.firstChild?.type).toBe(nodes.code_block);
            expectSavedQuoteSource(doc, select(doc));
        },
    );

    it.each([
        ['YFM tabs', '{% list tabs %}\n\n- Tab\n\n  Text\n\n{% endlist %}'],
        ['YFM radio tabs', '{% list tabs radio %}\n\n- Tab\n\n  Text\n\n{% endlist %}'],
    ])('should run quoteLink around selected %s and not at a cursor in its title', (_, markup) => {
        const doc = markupParser.parse(markup);
        const atCursor = runAction(doc, 'quoteLink', cursorIn(doc, 'Tab'));
        expect({enabled: atCursor.enabled, dispatched: atCursor.dispatched}).toEqual({
            enabled: false,
            dispatched: 0,
        });

        const {enabled, state} = runAction(doc, 'quoteLink', NodeSelection.create(doc, 0));
        expect(enabled).toBe(true);
        expect(state.doc.childCount).toBe(1);
        expect(state.doc.firstChild?.type).toBe(quoteLinkType(schema));
        expect(state.doc.firstChild?.firstChild?.eq(doc.child(0))).toBe(true);
    });
});

function expectSavedQuoteSource(doc: Node, selection: Selection) {
    const view = createView(doc, selection);
    try {
        const actions = bindActions(rawActions)(view);
        expect(actions.quoteLink.isEnable()).toBe(true);
        actions.quoteLink.run({});
        actions.addLinkToQuoteLink.run({});

        const [widget] = widgetDecorationPluginKey.getState(view.state)?.find() ?? [];
        const descriptor = widget?.spec.descriptor;
        assert(descriptor instanceof QuoteLinkWidgetDescriptor, 'Expected the quote source form');
        descriptor.renderReactElement(view, () => widget.from);
        descriptor.onSubmit({url: href, text: 'Source'});

        const quote = quoteLinkType(schema).create(
            {[QuoteLinkAttr.Cite]: href, [QuoteLinkAttr.DataContent]: 'Source'},
            doc.content,
        );
        expect(view.state.doc.eq(nodes.doc.create(null, quote))).toBe(true);
    } finally {
        view.destroy();
    }
}
