import {Schema} from '@gravity-ui/markdown-editor/pm/model';
import {EditorState, TextSelection} from '@gravity-ui/markdown-editor/pm/state';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {ExtensionsManager} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {describe, expect, it} from 'vitest';

import {YfmPageConstructorSpecsExtension} from './YfmPageConstructorSpecs';
import {addYfmPageConstructor} from './actions';

const {schema: baseSchema} = new ExtensionsManager({
    extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(YfmPageConstructorSpecsExtension),
}).buildDeps();

const schema = new Schema({
    nodes: baseSchema.spec.nodes.addToEnd('box', {
        group: 'block',
        content: 'paragraph+',
        isolating: true,
    }),
    marks: baseSchema.spec.marks,
});

describe('addYfmPageConstructor', () => {
    it.each([
        ['in a paragraph of the document', false, true],
        ['in a node that does not accept the block', true, false],
    ])('should be enabled %s', (_, boxed, expected) => {
        const paragraph = schema.nodes.paragraph.create();
        const doc = schema.nodes.doc.create(
            null,
            boxed ? schema.nodes.box.create(null, paragraph) : paragraph,
        );
        const state = EditorState.create({
            doc,
            selection: TextSelection.create(doc, boxed ? 2 : 1),
        });
        // The command of the action does not use the view.
        expect(addYfmPageConstructor.isEnable(state, undefined, {} as EditorView)).toBe(expected);
    });
});
