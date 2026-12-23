import {Schema} from 'prosemirror-model';
import {EditorState, TextSelection} from 'prosemirror-state';
import {builders} from 'prosemirror-test-builder';
import {describe, expect, it} from 'vitest';

import {WysiwygEditor} from 'src/wysiwyg/core/Editor';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {Breaks} from 'src/wysiwyg/extensions/markdown/Breaks';

import {applyCommand} from '../../../../../tests/utils';

import {getSchemaSpecs} from './CheckboxSpecs/schema';
import {splitCheckbox} from './plugin';

import {Checkbox} from './index';

const schema = new Schema({
    nodes: {
        doc: {content: 'block+'},
        text: {group: 'inline'},
        paragraph: {group: 'block', content: 'inline*'},
        ...getSchemaSpecs(),
    },
});

const {
    doc,
    paragraph: p,
    checkbox,
    checkbox_input: checkboxInput,
    checkbox_label: checkboxLabel,
} = builders(schema);

describe('checkbox', () => {
    it('should insert a line break inside the label on Shift-Enter', ({onTestFinished}) => {
        const editor = new WysiwygEditor({
            initialContent: '[ ] firstsecond',
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(Breaks, {preferredBreak: 'soft'})
                    .use(Checkbox, {}),
        });
        onTestFinished(() => editor.destroy());

        const {view} = editor;
        view.dispatch(view.state.tr.setSelection(TextSelection.create(editor.doc, 8)));
        editor.dom.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', shiftKey: true}));

        expect(editor.getValue()).toBe('[ ] first\nsecond');
    });

    describe('splitCheckbox', () => {
        it('should split checkbox content', () => {
            const state = EditorState.create({
                schema,
                doc: doc(checkbox(checkboxInput(), checkboxLabel('text123'))),
            });

            state.selection = new TextSelection(state.doc.resolve(7));

            const {res, tr} = applyCommand(state, splitCheckbox);

            expect(res).toBe(true);
            expect(tr.doc).toMatchNode(
                doc(
                    checkbox(checkboxInput(), checkboxLabel('text')),
                    checkbox(checkboxInput(), checkboxLabel('123')),
                ),
            );
        });

        it('should add empty checkbox if run at the end of checkbox', () => {
            const state = EditorState.create({
                schema,
                doc: doc(checkbox(checkboxInput(), checkboxLabel('text123'))),
            });

            state.selection = new TextSelection(state.doc.resolve(10));

            const {res, tr} = applyCommand(state, splitCheckbox);

            expect(res).toBe(true);
            expect(tr.doc).toMatchNode(
                doc(
                    checkbox(checkboxInput(), checkboxLabel('text123')),
                    checkbox(checkboxInput(), checkboxLabel('')),
                ),
            );
        });

        it('should remove checkbox with empty content', () => {
            const state = EditorState.create({
                schema,
                doc: doc(checkbox(checkboxInput(), checkboxLabel(''))),
            });

            state.selection = new TextSelection(state.doc.resolve(3));

            const {res, tr} = applyCommand(state, splitCheckbox);

            expect(res).toBe(true);
            expect(tr.doc).toMatchNode(doc(p()));
        });
    });
});
