import {ExtensionsManager} from '@gravity-ui/markdown-editor/core';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/specs';
import {describe, expect, it} from 'vitest';

import {formatEditorBlock} from '../../grammar';

import {EditorInEditorSpecs} from './EditorInEditorSpecs';
import {editorInEditorNodeName} from './const';

const {markupParser, serializer} = new ExtensionsManager({
    extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(EditorInEditorSpecs),
}).buildDeps();

describe('EditorInEditorSpecs', () => {
    it.each(['', 'First\n\nSecond\n', '````js\nexample\n````'])(
        'should preserve the nested Markdown %j across a round trip',
        (markup) => {
            const doc = markupParser.parse(
                ['Before', formatEditorBlock(markup), 'After'].join('\n\n'),
            );
            expect(doc.childCount).toBe(3);
            expect(doc.child(1).type.name).toBe(editorInEditorNodeName);
            expect(doc.child(1).attrs.markup).toBe(markup);
            expect(markupParser.parse(serializer.serialize(doc)).eq(doc)).toBe(true);
        },
    );
});
