// @vitest-environment jsdom
import {ExtensionsManager} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {describe, expect, it} from 'vitest';

import {Example} from '../Example';

const {markupParser, serializer} = new ExtensionsManager({
    extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(Example, {}),
}).buildDeps();

describe('Example', () => {
    it.each([':::example\n:::', ':::example\nFirst\n\nSecond\n:::'])(
        'should preserve %s through Markdown',
        (source) => {
            const doc = markupParser.parse(source);
            expect(doc.firstChild?.type.name).toBe('example');
            expect(markupParser.parse(serializer.serialize(doc)).toJSON()).toEqual(doc.toJSON());
        },
    );
});
