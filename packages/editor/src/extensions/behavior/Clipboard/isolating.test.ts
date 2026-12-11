import {history, undo} from 'prosemirror-history';
import {type Node, Schema, Slice} from 'prosemirror-model';
import {EditorState, TextSelection} from 'prosemirror-state';
import {builders} from 'prosemirror-test-builder';
import {EditorView} from 'prosemirror-view';
import {describe, expect, it} from 'vitest';

import {ExtensionsManager} from '#core';
import {BaseSchemaSpecs} from 'src/extensions/base/specs';
import {TableSpecs} from 'src/extensions/markdown/Table/TableSpecs';
import {DataTransferType} from 'src/utils/clipboard';

import {dispatchPasteEvent} from '../../../../tests/dispatch-event';

import {pasteIntoIsolatingPlugin} from './isolating';

import {Clipboard} from './index';

const schema = new Schema({
    nodes: {
        doc: {content: 'block+'},
        text: {group: 'inline'},
        paragraph: {group: 'block', content: 'inline*'},
        rule: {group: 'block'},
        card: {group: 'block', content: 'title body?', isolating: true},
        title: {content: 'text*', isolating: true},
        body: {content: 'block+', isolating: true},
        chips: {group: 'block', content: 'chip{0,2}', isolating: true},
        chip: {group: 'inline', inline: true, atom: true, attrs: {label: {default: ''}}},
    },
});

const {doc, paragraph: p, rule, card, title, body, chips, chip} = builders(schema);

/** `<a>` marks the selection. */
function paste(
    before: Node & {tag: Record<string, number>},
    slice: Slice,
    uiEvent: string | null = 'paste',
) {
    const state = EditorState.create({
        doc: before,
        selection: TextSelection.create(before, before.tag.a, before.tag.b ?? before.tag.a),
        plugins: [history(), pasteIntoIsolatingPlugin()],
    });
    const tr = state.tr.replaceSelection(slice);
    if (uiEvent) tr.setMeta('uiEvent', uiEvent);
    return state.apply(tr);
}

const blocks = (...nodes: Node[]) => new Slice(doc(...nodes).content, 0, 0);
const text = (...nodes: Node[]) => new Slice(doc(...nodes).content, 1, 0);

describe('paste into an isolating node', () => {
    it('should keep the text that the node accepts and put the other blocks after it', () => {
        const state = paste(doc(card(title('ab<a>cd'), body(p('Body')))), text(p('x'), p('y')));
        expect(state.doc).toEqual(doc(card(title('abxcd'), body(p('Body'))), p('y')));
        expect(state.selection.$from.parent.textContent).toBe('abxcd');
        expect(state.selection.$from.parentOffset).toBe(3);
    });

    it.each(['paste', 'drop'])('should keep the node whole on %s of a block', (uiEvent) => {
        const state = paste(doc(card(title('Title<a>'), body(p('Body')))), blocks(rule()), uiEvent);
        expect(state.doc).toEqual(doc(card(title('Title'), body(p('Body'))), rule()));
    });

    it('should put a pasted node of the same type after the node', () => {
        const pasted = card(title('Pasted'));
        const state = paste(doc(card(title('Ti<a>tle'), body(p('Body')))), blocks(pasted));
        expect(state.doc).toEqual(doc(card(title('Title'), body(p('Body'))), pasted));
    });

    it('should put the pasted content after the node when the pieces do not join', () => {
        const state = paste(
            doc(chips(chip({label: 'A'}), '<a>', chip({label: 'B'}))),
            new Slice(doc(p(chip({label: 'C'}))).content, 1, 1),
        );
        expect(state.doc).toEqual(
            doc(chips(chip({label: 'A'}), chip({label: 'B'})), p(chip({label: 'C'}))),
        );
    });

    it('should leave a paste that the node accepts', () => {
        const state = paste(doc(card(title('ab<a>cd'))), text(p('x')));
        expect(state.doc).toEqual(doc(card(title('abxcd'))));
    });

    it('should leave a split made by an edit other than a paste', () => {
        const state = paste(doc(card(title('Title<a>'), body(p('Body')))), blocks(rule()), null);
        expect(state.doc.childCount).toBe(3);
    });

    it('should undo the paste in one step', () => {
        const before = doc(card(title('Title<a>'), body(p('Body'))));
        const state = paste(before, blocks(rule()));
        let undone = state;
        undo(state, (tr) => {
            undone = state.apply(tr);
        });
        expect(undone.doc.toJSON()).toEqual(before.toJSON());
    });

    it('should keep a Markdown table whole when paragraphs are pasted into a cell', () => {
        const {markupParser, plugins} = new ExtensionsManager({
            extensions: (builder) =>
                builder.use(BaseSchemaSpecs, {}).use(TableSpecs).use(Clipboard, {}),
        }).build();
        const before = markupParser.parse('| A | B |\n| - | - |\n| C | D |');
        let cell = 0;
        before.descendants((node, pos) => {
            if (node.text === 'C') cell = pos + 1;
        });
        const view = new EditorView(null, {
            state: EditorState.create({
                doc: before,
                selection: TextSelection.create(before, cell),
                plugins,
            }),
        });
        dispatchPasteEvent(view, {[DataTransferType.Yfm]: 'x\n\ny'});
        expect(view.state.doc.toJSON()).toEqual(
            markupParser.parse('| A | B |\n| - | - |\n| Cx | D |\n\ny').toJSON(),
        );
        view.destroy();
    });
});
