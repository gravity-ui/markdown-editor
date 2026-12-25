import {Fragment, Slice} from 'prosemirror-model';
import {describe, expect, it} from 'vitest';

import {ExtensionsManager} from '#core';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {Table} from 'src/wysiwyg/extensions/markdown/Table';
import {markdownTableMatrix} from 'src/wysiwyg/extensions/markdown/Table/matrix';
import {readMatrixSlice} from 'src/wysiwyg/utils/table/matrix/slice';

describe('Matrix slice readers', () => {
    it.each([null, 'invalid'] as const)(
        'should keep reader result %s for whole tables and fragments',
        (result) => {
            const {markupParser} = new ExtensionsManager({
                extensions: (builder) =>
                    builder
                        .use(BaseSchemaSpecs, {})
                        .use(Table)
                        .overrideNodeSpec('table', (spec) => ({
                            ...spec,
                            tableMatrix: {
                                ...markdownTableMatrix,
                                clipboard: {readSlice: () => result},
                            },
                        })),
            }).buildDeps();
            const table = markupParser.parse('| H |\n| --- |\n| A |').child(0);

            expect(readMatrixSlice(new Slice(Fragment.from(table), 0, 0))).toBe(result);
            expect(readMatrixSlice(new Slice(Fragment.from(table.child(1)), 0, 0))).toBe(result);
        },
    );
});
