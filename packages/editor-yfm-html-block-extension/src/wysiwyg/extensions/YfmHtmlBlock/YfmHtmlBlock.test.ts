import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import {builders} from '@gravity-ui/markdown-editor/pm/test-builder';
import {ExtensionsManager} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {
    BaseNode,
    BaseSchemaSpecs,
    BlockquoteSpecs,
    ListNode,
    ListsAttr,
    ListsSpecs,
    blockquoteNodeName,
} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import dd from 'ts-dedent';
import {describe, expect, it, vi} from 'vitest';

import {YfmHtmlBlockSpecs} from './YfmHtmlBlockSpecs/YfmHtmlBlockSpecs';
import {YfmHtmlBlockAttrs, yfmHtmlBlockNodeName} from './YfmHtmlBlockSpecs/const';

vi.mock(import('@gravity-ui/markdown-editor/wysiwyg/utils'), async (importOriginal) => {
    const actual = await importOriginal();
    return {
        ...actual,
        generateEntityId: (name = 'entity') => `${name}-8bca-mocked-7abc`,
    };
});

const {
    schema,
    markupParser: parser,
    serializer,
} = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BaseSchemaSpecs, {})
            .use(BlockquoteSpecs)
            .use(ListsSpecs)
            .use(YfmHtmlBlockSpecs, {}),
}).buildDeps();

const {doc, q, li, ul, yfmHtmlBlock} = builders<'doc' | 'q' | 'li' | 'ul' | 'yfmHtmlBlock'>(
    schema,
    {
        doc: {nodeType: BaseNode.Doc},
        q: {nodeType: blockquoteNodeName},
        li: {nodeType: ListNode.ListItem},
        ul: {nodeType: ListNode.BulletList},
        yfmHtmlBlock: {nodeType: yfmHtmlBlockNodeName},
    },
);

describe('YfmHtmlBlock extension', () => {
    it('should parse yfmHtmlBlock', () =>
        expectSameMarkup(
            '::: html\ncontent\n:::',
            doc(
                yfmHtmlBlock({
                    [YfmHtmlBlockAttrs.srcdoc]: 'content\n',
                    [YfmHtmlBlockAttrs.EntityId]: 'yfm_html_block-8bca-mocked-7abc',
                }),
            ),
        ));

    it('should serialize multiline yfmHtmlBlock inside blockquote', () => {
        const srcdoc = '<div>one</div>\n<div>two</div>\n';
        const markup = dd`
        > ::: html
        > <div>one</div>
        > <div>two</div>
        > :::
        `.trim();

        expectSameMarkup(
            markup,
            doc(
                q(
                    yfmHtmlBlock({
                        [YfmHtmlBlockAttrs.srcdoc]: srcdoc,
                        [YfmHtmlBlockAttrs.EntityId]: 'yfm_html_block-8bca-mocked-7abc',
                    }),
                ),
            ),
        );
    });

    it('should preserve trailing blank line in blockquoted yfmHtmlBlock content', () => {
        const srcdoc = '<div>one</div>\n\n';
        const markup = ['> ::: html', '> <div>one</div>', '> ', '> :::'].join('\n');

        expectSameMarkup(
            markup,
            doc(
                q(
                    yfmHtmlBlock({
                        [YfmHtmlBlockAttrs.srcdoc]: srcdoc,
                        [YfmHtmlBlockAttrs.EntityId]: 'yfm_html_block-8bca-mocked-7abc',
                    }),
                ),
            ),
        );
    });

    it('should preserve trailing blank line in yfmHtmlBlock content', () => {
        const srcdoc = '<div>one</div>\n\n';
        const markup = ['::: html', '<div>one</div>', '', ':::'].join('\n');

        expectSameMarkup(
            markup,
            doc(
                yfmHtmlBlock({
                    [YfmHtmlBlockAttrs.srcdoc]: srcdoc,
                    [YfmHtmlBlockAttrs.EntityId]: 'yfm_html_block-8bca-mocked-7abc',
                }),
            ),
        );
    });

    it('should serialize multiline yfmHtmlBlock inside list item', () => {
        const srcdoc = '<div>one</div>\n<div>two</div>\n';
        const markup = dd`
        * ::: html
          <div>one</div>
          <div>two</div>
          :::
        `.trim();

        expectSameMarkup(
            markup,
            doc(
                ul(
                    {[ListsAttr.Markup]: '*', [ListsAttr.Tight]: false},
                    li(
                        {[ListsAttr.Markup]: '*'},
                        yfmHtmlBlock({
                            [YfmHtmlBlockAttrs.srcdoc]: srcdoc,
                            [YfmHtmlBlockAttrs.EntityId]: 'yfm_html_block-8bca-mocked-7abc',
                        }),
                    ),
                ),
            ),
        );
    });
});

function expectSameMarkup(markup: string, expectedDoc: Node) {
    expect(parser.parse(markup).toJSON()).toEqual(expectedDoc.toJSON());
    expect(serializer.serialize(expectedDoc)).toBe(markup);
}
