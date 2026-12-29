import {builders} from 'prosemirror-test-builder';
import {describe, expect, it} from 'vitest';

import {parseDOM} from '../../../../../tests/parse-dom';
import {createMarkupChecker} from '../../../../../tests/sameMarkup';
import {ExtensionsManager} from '../../../core';
import {BaseNode, BaseSchemaSpecs} from '../../base/specs';
import {BoldSpecs, boldMarkName} from '../Bold/BoldSpecs';
import {ImageAttr, ImageSpecs, imageNodeName} from '../Image/ImageSpecs';

import {HeadingSpecs, headingToMarkdown} from './HeadingSpecs';
import {headingLevelAttr, headingNodeName} from './const';

const {
    schema,
    markupParser: parser,
    serializer,
} = new ExtensionsManager({
    extensions: (builder) =>
        builder.use(BaseSchemaSpecs, {}).use(HeadingSpecs, {}).use(BoldSpecs).use(ImageSpecs),
}).buildDeps();

const {doc, b, p, h, h1, h2, h3, h4, h5, h6, img} = builders<
    'doc' | 'p' | 'h' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'img',
    'b'
>(schema, {
    doc: {nodeType: BaseNode.Doc},
    b: {nodeType: boldMarkName},
    p: {nodeType: BaseNode.Paragraph},
    h: {nodeType: headingNodeName},
    h1: {nodeType: headingNodeName, [headingLevelAttr]: 1},
    h2: {nodeType: headingNodeName, [headingLevelAttr]: 2},
    h3: {nodeType: headingNodeName, [headingLevelAttr]: 3},
    h4: {nodeType: headingNodeName, [headingLevelAttr]: 4},
    h5: {nodeType: headingNodeName, [headingLevelAttr]: 5},
    h6: {nodeType: headingNodeName, [headingLevelAttr]: 6},
    img: {nodeType: imageNodeName, [ImageAttr.Src]: 'a.png'},
});

const {same, parse, serialize} = createMarkupChecker({parser, serializer});

describe('Heading extension', () => {
    it.each(['\n', '\r', '\r\n'])('should normalize %j inside a renamed heading', (ending) => {
        const deps = new ExtensionsManager({
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .addNodeSpec('title', () => ({
                        content: 'inline*',
                        group: 'block',
                        attrs: {[headingLevelAttr]: {default: 1}},
                    }))
                    .addMarkdownTokenParserSpec('heading', () => ({
                        name: 'title',
                        type: 'block',
                        getAttrs: (token) => ({[headingLevelAttr]: Number(token.tag.slice(1))}),
                    }))
                    .addNodeSerializerSpec('title', () => headingToMarkdown()),
        }).buildDeps();
        const title = deps.schema.nodes.title.create(null, deps.schema.text(`x${ending}y`));
        const input = deps.schema.nodes.doc.create(null, title);

        expect(deps.serializer.serialize(input)).toBe('# x y');
    });

    it('should keep a hash before an image without extra escaping', () => {
        same('# #![](a.png)', doc(h1('#', img())));
    });

    it.each(['#', '##', '###'])(
        'should preserve a heading with only hash characters %s',
        (text) => {
            same('# \\' + text, doc(h1(text)));
        },
    );

    it('should keep hash text before trailing heading spaces', () => {
        const content = doc(h1('# '));

        serialize(content, String.raw`# \# `);
        parse(serializer.serialize(content), doc(h1('#')));
    });

    it.each([
        {text: 'not heading #', markup: String.raw`# not heading \#`},
        {text: 'a\t##', markup: String.raw`# a	\##`},
        {text: '# #', markup: String.raw`# # \#`},
    ])('should escape a trailing hash sequence in heading content $text', ({text, markup}) => {
        same(markup, doc(h1(text)));
    });

    it('should escape a trailing hash sequence after marks', () => {
        same(String.raw`# **bold** \#`, doc(h1(b('bold'), ' #')));
    });

    it.each([
        {text: '1. foo', markup: '# 1. foo'},
        {text: '# literal', markup: '# # literal'},
    ])('should preserve block markers inside heading content $text', ({text, markup}) => {
        same(markup, doc(h1(text)));
    });

    it('should escape inline YFM markers inside heading content', () => {
        same(String.raw`# \+\+text\+\+`, doc(h1('++text++')));
    });

    it('should parse h1', () => {
        same('# one', doc(h1('one')));
    });

    it('should parse h2', () => {
        same('## two', doc(h2('two')));
    });

    it('should parse h3', () => {
        same('### three', doc(h3('three')));
    });

    it('should parse h4', () => {
        same('#### four', doc(h4('four')));
    });

    it('should parse h5', () => {
        same('##### five', doc(h5('five')));
    });

    it('should parse h6', () => {
        same('###### six', doc(h6('six')));
    });

    it('should parse heading with marks', () => {
        same('## heading with **bold**', doc(h2('heading with ', b('bold'))));
    });

    it('should parse few headings', () => {
        const markup = [
            '# h1',
            '',
            '## h2',
            '',
            '### h3',
            '',
            '#### h4',
            '',
            '##### h5',
            '',
            '###### h6',
            '',
            'para',
        ].join('\n');

        same(markup, doc(h1('h1'), h2('h2'), h3('h3'), h4('h4'), h5('h5'), h6('h6'), p('para')));
    });

    it.each([1, 2, 3, 4, 5, 6])('should parse html - h%s tag', (lvl) => {
        parseDOM(
            schema,
            `<h${lvl}>Heading ${lvl}</h${lvl}>`,
            doc(h({[headingLevelAttr]: lvl}, `Heading ${lvl}`)),
        );
    });
});
