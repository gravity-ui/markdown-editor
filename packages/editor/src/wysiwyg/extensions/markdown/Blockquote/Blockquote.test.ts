import {builders} from 'prosemirror-test-builder';
import {describe, it} from 'vitest';

import {parseDOM} from '../../../../../tests/parse-dom';
import {createMarkupChecker} from '../../../../../tests/sameMarkup';
import {ExtensionsManager} from '../../../core';
import {BaseNode, BaseSchemaSpecs} from '../../base/specs';

import {BlockquoteSpecs, blockquoteNodeName} from './BlockquoteSpecs';

const {
    schema,
    markupParser: parser,
    serializer,
} = new ExtensionsManager({
    extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(BlockquoteSpecs),
}).buildDeps();

const {doc, p, q} = builders<'doc' | 'p' | 'q'>(schema, {
    doc: {nodeType: BaseNode.Doc},
    p: {nodeType: BaseNode.Paragraph},
    q: {nodeType: blockquoteNodeName},
});

const {same} = createMarkupChecker({parser, serializer});

describe('Blockquote extension', () => {
    it('should parse a blockquote', () => same('> hello!', doc(q(p('hello!')))));

    it('should parse a nested blockquote', () => same('> > hello!', doc(q(q(p('hello!'))))));

    it('should parse a blockquote with few paragraphs', () => {
        same(['> hello', '>', '> world!'].join('\n'), doc(q(p('hello'), p('world!'))));
    });

    it('should parse html - blockquote tag', () => {
        parseDOM(
            schema,
            '<div><blockquote>text in blockquote</blockquote></div>',
            doc(q(p('text in blockquote'))),
        );
    });
});
