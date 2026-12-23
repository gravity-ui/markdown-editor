// @vitest-environment jsdom
import {Schema} from '@gravity-ui/markdown-editor/pm/model';
import {EditorState, NodeSelection, TextSelection} from '@gravity-ui/markdown-editor/pm/state';
import {ExtensionsManager} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {describe, expect, it, vi} from 'vitest';

import {ExampleSpecs} from '../../ExampleSpecs/ExampleSpecs';
import {insertExample} from '../insertExample';

const {schema, markupParser, serializer} = new ExtensionsManager({
    extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(ExampleSpecs),
}).buildDeps();

describe('insertExample', () => {
    it('should select the inserted text for editing', () => {
        const doc = markupParser.parse('Notes\n\nNext');
        let state = EditorState.create({schema, doc, selection: TextSelection.create(doc, 3)});
        expect(
            insertExample(state, (tr) => {
                state = state.apply(tr);
            }),
        ).toBe(true);
        state = state.apply(state.tr.insertText('First line'));
        expect(serializer.serialize(state.doc)).toBe(
            'Notes\n\n:::example\n\nFirst line\n\n:::\n\nNext',
        );
    });
    it('should reject insertion when the enclosing block only accepts paragraphs', () => {
        const nested = new Schema({
            nodes: schema.spec.nodes.addToEnd('paragraphOnly', {
                group: 'block',
                content: 'paragraph+',
            }),
            marks: schema.spec.marks,
        });
        const doc = nested.node(
            'doc',
            null,
            nested.node('paragraphOnly', null, nested.node('paragraph')),
        );
        const state = EditorState.create({doc, selection: TextSelection.create(doc, 2)});
        const dispatch = vi.fn();
        expect(insertExample(state)).toBe(false);
        expect(insertExample(state, dispatch)).toBe(false);
        expect(dispatch).not.toHaveBeenCalled();
    });
    it.each(['text', 'node'])('should disable insertion for a %s selection', (kind) => {
        const doc = markupParser.parse('Notes');
        const selection =
            kind === 'text' ? TextSelection.create(doc, 1, 3) : NodeSelection.create(doc, 0);
        const state = EditorState.create({schema, doc, selection});
        expect(insertExample(state)).toBe(false);
    });
});
