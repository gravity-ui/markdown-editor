// @vitest-environment jsdom
import {ReactRenderStorage} from '@gravity-ui/markdown-editor/common/react-utils';
import type {Node, NodeSpec} from '@gravity-ui/markdown-editor/pm/model';
import {EditorState, type Selection, TextSelection} from '@gravity-ui/markdown-editor/pm/state';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {
    type ExtensionAuto,
    ExtensionsManager,
    bindActions,
} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {BaseSchema, ReactRendererExtension} from '@gravity-ui/markdown-editor/wysiwyg/extensions';
import {describe, expect, it, vi} from 'vitest';

import {LatexExtension} from './Latex';

const restrictedNodes: Record<string, NodeSpec> = {
    box: {group: 'block', content: 'line+', isolating: true, toDOM: () => ['div', 0]},
    line: {content: 'text*', marks: '', toDOM: () => ['p', 0]},
    title: {group: 'block', content: 'text*', isolating: true, marks: '', toDOM: () => ['h2', 0]},
    formula: {group: 'block', content: 'text | math_inline', toDOM: () => ['p', 0]},
};

const Restricted: ExtensionAuto = (builder) => {
    for (const [name, spec] of Object.entries(restrictedNodes)) {
        builder
            .addNodeSpec(name, () => spec)
            .addMarkdownTokenParserSpec(name, () => ({name, type: 'block'}))
            .addNodeSerializerSpec(name, () => () => {});
    }
};

const {schema, plugins, rawActions, nodeViews} = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BaseSchema, {})
            .use(ReactRendererExtension, new ReactRenderStorage())
            .use(LatexExtension, {loadRuntimeScript: () => {}})
            .use(Restricted),
}).build();
const {nodes} = schema;

const textblock = (type: string) =>
    nodes.doc.create(null, nodes[type].create(null, schema.text('ab')));

const runAction = (doc: Node, name: string, selection: Selection) => {
    const view = new EditorView(document.createElement('div'), {
        nodeViews,
        state: EditorState.create({doc, plugins, selection}),
    });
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

describe('Latex action availability under schema constraints', () => {
    it.each(['toLatexBlock', 'addLatexInline'])(
        'should disable %s inside a box that only allows line nodes',
        (name) => {
            const line = nodes.line.create(null, schema.text('ab'));
            const doc = nodes.doc.create(null, nodes.box.create(null, line));
            const {enabled, dispatched} = runAction(doc, name, TextSelection.create(doc, 3));
            expect({enabled, dispatched}).toEqual({enabled: false, dispatched: 0});
        },
    );

    it.each(['toLatexBlock', 'addLatexInline'])(
        'should neither enable nor run %s in a node without children and marks',
        (name) => {
            const doc = textblock('title');
            const {enabled, dispatched} = runAction(doc, name, TextSelection.create(doc, 2));
            expect({enabled, dispatched}).toEqual({enabled: false, dispatched: 0});
        },
    );

    it('should put the selected text into an inline formula in place of the selection', () => {
        const doc = textblock('formula');
        const {enabled, state} = runAction(doc, 'addLatexInline', TextSelection.create(doc, 1, 3));
        expect(enabled).toBe(true);
        expect(state.doc.toString()).toBe('doc(formula(math_inline("ab")))');
        expect(state.selection.$from.parent.type).toBe(nodes.math_inline);
    });
});
