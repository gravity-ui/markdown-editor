// @vitest-environment jsdom
import {BaseSchema, ReactRenderStorage, ReactRendererExtension} from '@gravity-ui/markdown-editor';
import {bindActions} from '@gravity-ui/markdown-editor/_/core/utils/actions.js';
import {type ExtensionAuto, ExtensionsManager} from '@gravity-ui/markdown-editor/core';
import type {Node, NodeSpec} from '@gravity-ui/markdown-editor/pm/model';
import {EditorState, type Selection, TextSelection} from '@gravity-ui/markdown-editor/pm/state';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {describe, expect, it, vi} from 'vitest';

import {Math as MathExtension} from '.';

const restrictedNodes: Record<string, NodeSpec> = {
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

const {schema, plugins, rawActions} = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BaseSchema, {})
            .use(ReactRendererExtension, new ReactRenderStorage())
            .use(MathExtension, {loadRuntimeScript: () => {}})
            .use(Restricted),
}).build();
const {nodes} = schema;

const textblock = (type: string) =>
    nodes.doc.create(null, nodes[type].create(null, schema.text('ab')));

const runAction = (doc: Node, name: string, selection: Selection) => {
    const view = new EditorView(document.createElement('div'), {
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

describe('Math action availability under schema constraints', () => {
    it.each(['toMathBlock', 'addMathInline'])(
        'should neither enable nor run %s in a node without children and marks',
        (name) => {
            const doc = textblock('title');
            const {enabled, dispatched} = runAction(doc, name, TextSelection.create(doc, 2));
            expect({enabled, dispatched}).toEqual({enabled: false, dispatched: 0});
        },
    );

    it('should put the selected text into an inline formula in place of the selection', () => {
        const doc = textblock('formula');
        const {enabled, state} = runAction(doc, 'addMathInline', TextSelection.create(doc, 1, 3));
        expect(enabled).toBe(true);
        expect(state.doc.toString()).toBe('doc(formula(math_inline("ab")))');
        expect(state.selection.$from.parent.type).toBe(nodes.math_inline);
    });
});
