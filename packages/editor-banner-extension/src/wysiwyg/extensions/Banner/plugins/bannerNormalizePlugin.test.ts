import {ExtensionsManager} from '@gravity-ui/markdown-editor/core';
import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {EditorState} from '@gravity-ui/markdown-editor/pm/state.js';
import {
    BaseNode,
    BaseSchemaSpecs,
    BlockquoteSpecs,
    HeadingSpecs,
    ImageSpecs,
} from '@gravity-ui/markdown-editor/specs';
import {
    bannerContentTokenName,
    bannerImageTokenName,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';
import {describe, expect, it} from 'vitest';

import {BannerSpecs} from '../BannerSpecs';

import {bannerNormalizePlugin} from './bannerNormalizePlugin';

const {schema, markupParser, serializer} = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BaseSchemaSpecs, {})
            .use(BlockquoteSpecs)
            .use(HeadingSpecs, {})
            .use(ImageSpecs)
            .use(BannerSpecs),
}).buildDeps();

const {nodes} = schema;
const text = (value: string) => schema.text(value);
const paragraph = (value: string) => nodes[BaseNode.Paragraph].create(null, text(value));

/** Inserts `node` at the end of `markup` and returns the Markdown after the normalizer. */
function insert(node: Node, markup = 'Before') {
    const state = EditorState.create({
        doc: markupParser.parse(markup),
        plugins: [bannerNormalizePlugin()],
    });
    const {state: next} = state.applyTransaction(state.tr.insert(state.doc.content.size, node));
    return serializer.serialize(next.doc);
}

describe('bannerNormalizePlugin', () => {
    it.each([
        ['a title', () => nodes[bannerTitleTokenName].create(null, text('Title')), 'Title'],
        [
            'a description',
            () =>
                nodes[bannerContentTokenName].create(null, [
                    paragraph('One'),
                    nodes.heading.create({level: 2}, text('Two')),
                ]),
            'One\n\n## Two',
        ],
        [
            'an image',
            () => nodes[bannerImageTokenName].create({src: '/team.png', alt: 'Team'}),
            '![Team](/team.png)',
        ],
    ])('should turn %s outside a banner into its content', (_, create, expected) => {
        expect(insert(create())).toBe(`Before\n\n${expected}`);
    });

    it.each([
        ['an empty title', () => nodes[bannerTitleTokenName].create()],
        ['an image without an address', () => nodes[bannerImageTokenName].create()],
    ])('should remove %s outside a banner', (_, create) => {
        expect(insert(create())).toBe('Before');
    });

    it('should unwrap a part nested in another block', () => {
        const quote = nodes.blockquote.create(
            null,
            nodes[bannerTitleTokenName].create(null, text('Title')),
        );
        expect(insert(quote)).toBe('Before\n\n> Title');
    });

    it('should keep the parts of a banner', () => {
        const markup =
            ':::banner{height="s" width="m"}\n\n::banner-title[Title]\n\n::banner-image[Team](/team.png)\n\n:::';
        expect(insert(paragraph('After'), markup)).toBe(`${markup}\n\nAfter`);
    });
});
