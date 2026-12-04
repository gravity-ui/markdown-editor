// @vitest-environment jsdom
import {ExtensionsManager} from '@gravity-ui/markdown-editor/core';
import {deleteSelection} from '@gravity-ui/markdown-editor/pm/commands.js';
import {history, undo} from '@gravity-ui/markdown-editor/pm/history.js';
import {DOMParser, DOMSerializer, type Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {EditorState, NodeSelection, TextSelection} from '@gravity-ui/markdown-editor/pm/state.js';
import {type Decoration, DecorationSet, EditorView} from '@gravity-ui/markdown-editor/pm/view.js';
import {
    BaseSchemaSpecs,
    BlockquoteSpecs,
    LinkSpecs,
    ListsSpecs,
} from '@gravity-ui/markdown-editor/specs';
import {describe, expect, it} from 'vitest';

import {BannerSpecs} from '../Banner/BannerSpecs';
import {setBannerDimension} from '../Banner/commands';

import {Button} from './Button';
import {WButtonNodeView} from './ButtonNodeView';
import {ButtonSpecs, buttonNodeType} from './ButtonSpecs';
import {selectButtonAfter, selectButtonBefore, setButtonAttrs} from './commands';
import {buttonSettingsWindow, setButtonSettingsOpen} from './plugins/ButtonSettingsPlugin';

const {schema, markupParser, serializer} = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BaseSchemaSpecs, {})
            .use(BlockquoteSpecs)
            .use(ListsSpecs)
            .use(LinkSpecs)
            .use(BannerSpecs)
            .use(ButtonSpecs),
}).buildDeps();
const button =
    ':button[Read more](/page?a=1&b=2 "Read the page"){view="outline" color="blue" target="_blank"}';

const buttonPos = (doc: Node) => {
    let found = -1;
    doc.descendants((node, pos) => {
        if (found < 0 && node.type.name === 'button') found = pos;
    });
    return found;
};

function createButtonView(doc: (nodeSchema: typeof schema) => Node) {
    const deps = new ExtensionsManager({
        extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(Button),
    }).build();
    return new EditorView(document.createElement('div'), {
        state: EditorState.create({doc: doc(deps.schema), schema: deps.schema}),
        nodeViews: deps.nodeViews,
    });
}

const buttons = (root: Node) => {
    const result: unknown[] = [];
    root.descendants((node) => {
        if (node.type.name === 'button') result.push(node.toJSON());
    });
    return result;
};

function createState(markup: string) {
    let state = EditorState.create({schema, doc: markupParser.parse(markup), plugins: [history()]});
    const dispatch = (transaction: Parameters<typeof state.apply>[0]) => {
        state = state.apply(transaction);
    };
    return {state: () => state, dispatch};
}

describe('Button extension', () => {
    it('should parse a button as an inline atom between the texts around it', () => {
        const paragraph = markupParser.parse(`Press ${button} now`).child(0);
        expect(paragraph.childCount).toBe(3);
        expect(paragraph.child(1).type.name).toBe('button');
        expect(paragraph.child(1).isAtom).toBe(true);
        expect(paragraph.child(1).attrs).toEqual({
            href: '/page?a=1&b=2',
            title: 'Read the page',
            view: 'outline',
            color: 'blue',
            target: '_blank',
            label: 'Read more',
        });
    });
    it.each([
        [':button[Label]', ':button[Label]{view="action" color="standard"}'],
        [
            ':button[Label](){view="action" color="standard" target="_self"}',
            ':button[Label]{view="action" color="standard"}',
        ],
        [':button[Label]{view="normal"}', ':button[Label]{view="normal" color="gray"}'],
        [
            ':button[Label](/page){target="_blank" color="blue" view="outline"}',
            ':button[Label](/page){view="outline" color="blue" target="_blank"}',
        ],
        [
            ':button[Label]{target="_top"}',
            ':button[Label]{view="action" color="standard" target="_top"}',
        ],
        [':button[\\[x\\] a\\\\b]', ':button[\\[x\\] a\\\\b]{view="action" color="standard"}'],
        [':button[**Bold**]', ':button[**Bold**]{view="action" color="standard"}'],
        [
            ':button[Label](/image&copy;.png?a=1&amp;b=2)',
            ':button[Label](/image%C2%A9.png?a=1&b=2){view="action" color="standard"}',
        ],
        [
            ':button[Label](/a?x=\\"1\\")',
            ':button[Label](/a?x=%221%22){view="action" color="standard"}',
        ],
        [
            ':button[Label](</a (b)> \'A "quoted" \\\\ title\')',
            ':button[Label](/a%20\\(b\\) "A \\"quoted\\" \\\\ title"){view="action" color="standard"}',
        ],
        [
            ':button[Label](/page "Literal &amp;amp;")',
            ':button[Label](/page "Literal &amp;amp;"){view="action" color="standard"}',
        ],
        [':button[Label]{href="/page"}', ':button[Label]{view="action" color="standard"}'],
    ])('should save %j as %j', (source, expected) => {
        expect(serializer.serialize(markupParser.parse(source))).toBe(expected);
    });
    it.each([
        button,
        `Press ${button} and read`,
        `${button} ${button}`,
        `:::banner\n${button} ${button}\n:::`,
        `> ${button}`,
        `- ${button}`,
        `Text ${button} [link](/page)`,
    ])('should preserve buttons across mode switches in %j', (source) => {
        const doc = markupParser.parse(source);
        const serialized = serializer.serialize(doc);
        expect(markupParser.parse(serialized).toJSON()).toEqual(doc.toJSON());
        const container = document.createElement('div');
        container.append(DOMSerializer.fromSchema(schema).serializeFragment(doc.content));
        expect(buttons(DOMParser.fromSchema(schema).parse(container))).toEqual(buttons(doc));
    });
    it('should save the placeholder as the label of an empty button', () => {
        const doc = schema.node('doc', null, [
            schema.node('paragraph', null, [buttonNodeType(schema).create({view: 'flat'})]),
        ]);
        expect(serializer.serialize(doc)).toBe(':button[Button]{view="flat" color="standard"}');
        expect(doc.child(0).child(0).attrs.label).toBe('');
    });
    it('should preserve buttons when resizing and undoing a banner', () => {
        const {state, dispatch} = createState(`:::banner\n${button}\n:::`);
        const original = state().doc;
        expect(setBannerDimension(0, 'height', 'l')(state(), dispatch)).toBe(true);
        expect(undo(state(), dispatch)).toBe(true);
        expect(state().doc.eq(original)).toBe(true);
        expect(markupParser.parse(serializer.serialize(state().doc)).eq(state().doc)).toBe(true);
    });
    it('should change attributes in separate undo steps and keep the label', () => {
        const {state, dispatch} = createState(button);
        const original = state().doc;
        dispatch(state().tr.setSelection(NodeSelection.create(state().doc, 1)));
        expect(setButtonAttrs(1, {view: 'normal', color: 'green'})(state(), dispatch)).toBe(true);
        expect(setButtonAttrs(1, {target: '_self', href: ''})(state(), dispatch)).toBe(true);
        expect(setButtonAttrs(1, {label: 'Open'})(state(), dispatch)).toBe(true);
        expect(serializer.serialize(state().doc)).toBe(
            ':button[Open]{view="normal" color="green"}',
        );
        expect(state().selection).toBeInstanceOf(NodeSelection);
        const changed = state();
        expect(setButtonAttrs(1, {label: 'Open'})(state(), dispatch)).toBe(true);
        expect(state()).toBe(changed);
        expect(undo(state(), dispatch)).toBe(true);
        expect(state().doc.child(0).child(0).attrs.label).toBe('Read more');
        expect(undo(state(), dispatch)).toBe(true);
        expect(state().doc.child(0).child(0).attrs.view).toBe('normal');
        expect(undo(state(), dispatch)).toBe(true);
        expect(state().doc.eq(original)).toBe(true);
        expect(setButtonAttrs(0, {view: 'flat'})(state(), dispatch)).toBe(false);
    });
    it('should replace a color that the new view lacks', () => {
        const {state, dispatch} = createState(':button[Open]{view="action" color="standard"}');
        expect(setButtonAttrs(1, {view: 'normal'})(state(), dispatch)).toBe(true);
        expect(serializer.serialize(state().doc)).toBe(':button[Open]{view="normal" color="gray"}');
    });
    it.each([
        ['Backspace after a button', selectButtonBefore, `Go ${button} now`, 1],
        ['Delete before a button', selectButtonAfter, `Go ${button} now`, 0],
        ['Backspace at the end of a row', selectButtonBefore, button, 1],
        ['Delete at the start of a row', selectButtonAfter, button, 0],
    ])(
        'should select the button on %s and remove it only as a selected node',
        (_name, command, source, side) => {
            const {state, dispatch} = createState(source);
            const pos = buttonPos(state().doc);
            dispatch(state().tr.setSelection(TextSelection.create(state().doc, pos + side)));
            const doc = state().doc;
            expect(command(state(), dispatch)).toBe(true);
            expect(state().doc).toBe(doc);
            expect(state().selection).toBeInstanceOf(NodeSelection);
            expect(state().selection.from).toBe(pos);
            expect(command(state(), dispatch)).toBe(false);
            expect(deleteSelection(state(), dispatch)).toBe(true);
            expect(buttons(state().doc)).toHaveLength(0);
            expect(undo(state(), dispatch)).toBe(true);
            expect(state().doc.eq(doc)).toBe(true);
        },
    );
    it.each([
        ['Backspace in a text', selectButtonBefore, 'Go now', 3, 3],
        ['Delete in a text', selectButtonAfter, 'Go now', 3, 3],
        ['Backspace before a button', selectButtonBefore, `${button} now`, 1, 1],
        ['Delete after a button', selectButtonAfter, `Go ${button}`, 5, 5],
        ['Backspace with a selected range', selectButtonBefore, `Go ${button} now`, 2, 6],
    ])('should leave %s to the editor', (_name, command, source, from, to) => {
        const {state, dispatch} = createState(source);
        dispatch(state().tr.setSelection(TextSelection.create(state().doc, from, to)));
        const before = state();
        expect(command(state(), dispatch)).toBe(false);
        expect(state()).toBe(before);
    });
    it.each([
        [button, 'Read more'],
        ['', 'Button'],
    ])('should copy the label of %j as plain text', (source, text) => {
        const node = source
            ? markupParser.parse(source).child(0).child(0)
            : buttonNodeType(schema).create();
        expect(
            schema
                .node('paragraph', null, [node])
                .textBetween(0, 1, '', (leaf) => String(leaf.type.spec.leafText?.(leaf))),
        ).toBe(text);
    });
    it.each([
        [{label: 'Open', href: '/page'}, 'Open', '/page', null],
        [{label: 'Open'}, 'Open', null, 'button'],
        [{href: '/page'}, 'Button', '/page', null],
        [{}, 'Button', null, 'button'],
    ])(
        'should expose the button %j as a control that opens its settings',
        (attrs, name, href, role) => {
            const view = createButtonView((nodeSchema) =>
                nodeSchema.node('doc', null, [
                    nodeSchema.node('paragraph', null, [buttonNodeType(nodeSchema).create(attrs)]),
                ]),
            );
            try {
                const dom = view.nodeDOM(1) as HTMLElement;
                expect(dom.getAttribute('href')).toBe(href);
                expect(dom.getAttribute('role')).toBe(role);
                expect(dom.getAttribute('aria-haspopup')).toBe('dialog');
                expect(dom.tabIndex).toBe(-1);
                expect(dom.textContent).toBe(name);
            } finally {
                view.destroy();
            }
        },
    );
    it.each([
        ['the style', {view: 'outline', color: 'blue'}],
        ['the link and the target', {href: '/other', target: '_blank'}],
        ['an empty link', {href: ''}],
        ['the label', {label: 'Read'}],
        ['an empty label', {label: ''}],
    ] as const)('should update the selected button in place when %s changes', (_name, attrs) => {
        const view = createButtonView((nodeSchema) =>
            nodeSchema.node('doc', null, [
                nodeSchema.node('paragraph', null, [
                    buttonNodeType(nodeSchema).create({label: 'Open', href: '/page'}),
                ]),
            ]),
        );
        const domState = (element: HTMLElement) => ({
            attrs: Object.fromEntries(
                Array.from(element.attributes, ({name, value}) => [
                    name,
                    name === 'class' ? value.split(' ').sort().join(' ') : value,
                ]),
            ),
            html: element.innerHTML,
        });
        try {
            view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, 1)));
            const dom = view.nodeDOM(1) as HTMLElement;
            expect(setButtonAttrs(1, attrs)(view.state, view.dispatch)).toBe(true);
            const node = view.state.doc.nodeAt(1) as Node;
            const fresh = new WButtonNodeView(node, view, () => 1, markupParser).dom;
            fresh.classList.add('ProseMirror-selectednode');
            fresh.draggable = true;
            expect(view.nodeDOM(1)).toBe(dom);
            expect(view.state.selection).toMatchObject({from: 1, node});
            expect(domState(dom)).toEqual(domState(fresh));
        } finally {
            view.destroy();
        }
    });
    it('should render a selectable atom without navigation and open its settings', () => {
        const deps = new ExtensionsManager({
            extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(Button),
        }).build();
        const doc = deps.markupParser.parse(button);
        const view = new EditorView(document.createElement('div'), {
            state: EditorState.create({doc, schema: deps.schema}),
            nodeViews: deps.nodeViews,
        });
        try {
            const dom = view.nodeDOM(1) as HTMLElement;
            expect(dom.tagName).toBe('A');
            expect(dom.getAttribute('href')).toBe('/page?a=1&b=2');
            expect(dom.contentEditable).toBe('false');
            expect(dom.textContent).toBe('Read more');
            expect(dom.dispatchEvent(new MouseEvent('click', {cancelable: true}))).toBe(false);
        } finally {
            view.destroy();
        }
    });
    it('should show the placeholder in an empty button', () => {
        const deps = new ExtensionsManager({
            extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(Button),
        }).build();
        const doc = deps.schema.node('doc', null, [
            deps.schema.node('paragraph', null, [buttonNodeType(deps.schema).create()]),
        ]);
        const view = new EditorView(document.createElement('div'), {
            state: EditorState.create({doc, schema: deps.schema}),
            nodeViews: deps.nodeViews,
        });
        try {
            expect((view.nodeDOM(1) as HTMLElement).textContent).toBe('Button');
        } finally {
            view.destroy();
        }
    });
});

describe('Button settings window', () => {
    function createSettingsState() {
        const deps = new ExtensionsManager({
            extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(Button),
        }).build();
        let state = EditorState.create({
            doc: deps.markupParser.parse(`Before ${button} after`),
            schema: deps.schema,
            plugins: deps.plugins,
        });
        const view = {
            get state() {
                return state;
            },
            dispatch: (tr: Parameters<typeof state.apply>[0]) => {
                state = state.apply(tr);
            },
        };
        const settings = () => {
            const decorations: Decoration[] = [];
            for (const plugin of state.plugins) {
                const set = plugin.props.decorations?.call(plugin, state);
                if (set instanceof DecorationSet) decorations.push(...set.find());
            }
            return buttonSettingsWindow(decorations);
        };
        const press = (key: string) =>
            state.plugins.some((plugin) =>
                plugin.props.handleKeyDown?.call(
                    plugin,
                    view as unknown as EditorView,
                    new KeyboardEvent('keydown', {key}),
                ),
            );
        const pos = buttonPos(state.doc);
        const selectButton = () =>
            view.dispatch(state.tr.setSelection(NodeSelection.create(state.doc, pos)));
        return {view, settings, press, pos, selectButton};
    }

    it('should show the window without the focus when the button is selected', () => {
        const {view, settings, pos, selectButton} = createSettingsState();
        expect(settings()).toBeUndefined();
        selectButton();
        expect(settings()).toEqual({focus: false});
        view.dispatch(view.state.tr.insert(1, view.state.schema.text('A')));
        expect(settings()).toEqual({focus: false});
        view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, pos)));
        expect(settings()).toBeUndefined();
    });

    it('should move the focus into the window by Enter and close it by Escape', () => {
        const {view, settings, press, selectButton} = createSettingsState();
        expect(press('Enter')).toBe(false);
        selectButton();
        expect(press('Enter')).toBe(true);
        expect(settings()).toEqual({focus: true});
        expect(press('Escape')).toBe(true);
        expect(settings()).toBeUndefined();
        view.dispatch(view.state.tr.insert(1, view.state.schema.text('A')));
        expect(settings()).toBeUndefined();
        expect(press('Escape')).toBe(false);
    });

    it('should open the window with the focus on a click', () => {
        const {view, settings, pos} = createSettingsState();
        const {state} = view;
        view.dispatch(
            setButtonSettingsOpen(
                state.tr.setSelection(NodeSelection.create(state.doc, pos)),
                true,
            ),
        );
        expect(settings()).toEqual({focus: true});
    });
});
