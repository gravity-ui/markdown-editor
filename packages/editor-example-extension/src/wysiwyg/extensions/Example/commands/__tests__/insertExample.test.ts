// @vitest-environment jsdom
import {ExtensionsManager} from '@gravity-ui/markdown-editor/core';
import {EditorState, NodeSelection, TextSelection} from '@gravity-ui/markdown-editor/pm/state';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/specs';
import {describe, expect, it} from 'vitest';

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
    it.each(['text', 'node'])('should disable insertion for a %s selection', (kind) => {
        const doc = markupParser.parse('Notes');
        const selection =
            kind === 'text' ? TextSelection.create(doc, 1, 3) : NodeSelection.create(doc, 0);
        const state = EditorState.create({schema, doc, selection});
        expect(insertExample(state)).toBe(false);
    });
});
