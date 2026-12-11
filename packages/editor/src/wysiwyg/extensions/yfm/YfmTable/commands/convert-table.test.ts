import {EditorState} from 'prosemirror-state';
import {expect, it} from 'vitest';

import {ExtensionsManager} from 'src/wysiwyg/core';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {TableSpecs} from 'src/wysiwyg/extensions/markdown/Table/TableSpecs';

import {applyCommand} from '../../../../../../tests/utils';
import {YfmTableSpecs} from '../YfmTableSpecs';
import {YfmTableAttr} from '../const';

import {convertToYfmTable} from './convert-table';

it('should keep GFM horizontal alignment when converting to a YFM table', () => {
    const {markupParser} = new ExtensionsManager({
        extensions: (builder) =>
            builder.use(BaseSchemaSpecs, {}).use(TableSpecs).use(YfmTableSpecs, {}),
    }).buildDeps();
    const doc = markupParser.parse(
        '| A | B | C | D |\n| --- | :--- | :---: | ---: |\n| 1 | 2 | 3 | 4 |',
    );
    const {tr} = applyCommand(EditorState.create({doc}), convertToYfmTable);
    const body = tr.doc.child(0).child(0);

    for (const row of body.children) {
        expect(row.children.map((cell) => cell.attrs[YfmTableAttr.CellHAlign])).toEqual([
            null,
            null,
            'center',
            'end',
        ]);
    }
});
