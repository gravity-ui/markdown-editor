import type {Node, NodeSpec} from 'prosemirror-model';
import {EditorState, TextSelection} from 'prosemirror-state';
import {EditorView} from 'prosemirror-view';
import {describe, expect, it} from 'vitest';

import {type ExtensionAuto, ExtensionsManager} from '../core';
import {BaseSchemaSpecs} from '../extensions/base/specs';
import {ReactRenderStorage, ReactRendererExtension} from '../extensions/behavior/ReactRenderer';
import {Bold} from '../extensions/markdown/Bold';
import {CodeSpecs} from '../extensions/markdown/Code/CodeSpecs';
import {HorizontalRule} from '../extensions/markdown/HorizontalRule';
import {Link} from '../extensions/markdown/Link';

import {inlineNodeInputRule} from './inputrules';

const restrictedNodes: Record<string, NodeSpec> = {
    box: {group: 'block', content: 'line+', toDOM: () => ['div', 0]},
    line: {content: 'text*', marks: '', toDOM: () => ['p', 0]},
    atom: {group: 'inline', inline: true, toDOM: () => ['span']},
};

const Restricted: ExtensionAuto = (builder) => {
    for (const [name, spec] of Object.entries(restrictedNodes)) {
        builder
            .addNodeSpec(name, () => spec)
            .addMarkdownTokenParserSpec(name, () => ({name, type: 'block'}))
            .addNodeSerializerSpec(name, () => () => {});
    }
    builder.addInputRules(({schema}) => ({
        rules: [inlineNodeInputRule(/@$/, () => schema.nodes.atom.create())],
    }));
};

const {schema, plugins} = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BaseSchemaSpecs, {})
            .use(CodeSpecs)
            .use(Bold, {})
            .use(HorizontalRule)
            .use(ReactRendererExtension, new ReactRenderStorage())
            .use(Link, {})
            .use(Restricted),
}).build();

const type = (doc: Node, pos: number, text: string) => {
    const view = new EditorView(document.createElement('div'), {
        state: EditorState.create({doc, plugins, selection: TextSelection.create(doc, pos)}),
    });
    for (const char of text) {
        const {from, to} = view.state.selection;
        if (!view.someProp('handleTextInput', (handle) => handle(view, from, to, char))) {
            view.dispatch(view.state.tr.insertText(char, from, to));
        }
    }
    const result = view.state.doc.toString();
    view.destroy();
    return result;
};

describe('input rules', () => {
    const {box, line, paragraph} = schema.nodes;

    it.each([
        ['**a** ', 'doc(paragraph(strong("a")))'],
        ['[a](/b) ', 'doc(paragraph(link("a")))'],
        ['---', 'doc(horizontal_rule, paragraph)'],
        ['@', 'doc(paragraph(atom))'],
    ])('should apply the rule for %j where the schema allows its result', (text, expected) => {
        expect(type(schema.node('doc', null, [paragraph.create()]), 1, text)).toBe(expected);
    });

    it.each(['**a** ', '[a](/b) ', '---', '@'])(
        'should keep %j as text where the schema does not allow the result of its rule',
        (text) => {
            const doc = schema.node('doc', null, [box.create(null, line.create())]);
            expect(type(doc, 2, text)).toBe(`doc(box(line(${JSON.stringify(text)})))`);
        },
    );
});
