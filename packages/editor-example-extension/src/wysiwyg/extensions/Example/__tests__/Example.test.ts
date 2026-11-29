// @vitest-environment jsdom
import {ExtensionsManager} from '@gravity-ui/markdown-editor/core';
import {EditorState} from '@gravity-ui/markdown-editor/pm/state';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/specs';
import {describe, expect, it} from 'vitest';

import {Example} from '../Example';
import {insertExample} from '../commands/insertExample';

const {schema, markupParser, serializer} = new ExtensionsManager({
    extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(Example, {}),
}).buildDeps();

describe('Example', () => {
    it.each(['::example', '::example A & <B> *C*'])(
        'should preserve %s through Markdown',
        (source) => {
            const doc = markupParser.parse(source);
            expect(doc.firstChild?.type.name).toBe('example');
            expect(serializer.serialize(doc)).toBe(source);
        },
    );
    it('should select the inserted text for editing', () => {
        let state = EditorState.create({schema, doc: markupParser.parse('Notes')});
        expect(
            insertExample(state, (tr) => {
                state = state.apply(tr);
            }),
        ).toBe(true);
        state = state.apply(state.tr.insertText('First line'));
        expect(serializer.serialize(state.doc)).toBe('Notes\n\n::example First line');
    });
});
