import {ExtensionsManager} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {
    BaseSchemaSpecs,
    BlockquoteSpecs,
} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {describe, expect, it} from 'vitest';

import {MermaidSpecs} from './MermaidSpecs/MermaidSpecs';

const {markupParser, serializer} = new ExtensionsManager({
    extensions: (builder) =>
        builder.use(BaseSchemaSpecs, {}).use(BlockquoteSpecs).use(MermaidSpecs, {}),
}).buildDeps();

describe('Mermaid extension', () => {
    it('should parse and serialize a fenced diagram', () => {
        const markup = '```mermaid\ncontent\n```\n';
        const doc = markupParser.parse(markup);

        expect(doc.toJSON()).toEqual({type: 'doc', content: [mermaidNode('content\n')]});
        expect(serializer.serialize(doc)).toBe(markup);
    });

    it('should preserve indentation in a diagram inside a blockquote', () => {
        const markup = [
            '> ```mermaid',
            '> sequenceDiagram',
            '>   Alice->>Bob: Hi Bob',
            '>   Bob->>Alice: Hi Alice',
            '> ```',
            '',
        ].join('\n');
        const doc = markupParser.parse(markup);
        const content = 'sequenceDiagram\n  Alice->>Bob: Hi Bob\n  Bob->>Alice: Hi Alice\n';

        expect(doc.toJSON()).toEqual({
            type: 'doc',
            content: [{type: 'blockquote', content: [mermaidNode(content)]}],
        });
        expect(serializer.serialize(doc)).toBe(markup);
    });
});

function mermaidNode(content: string) {
    return {
        type: 'mermaid',
        attrs: {
            content,
            class: 'mermaid',
            'data-entity-id': expect.stringMatching(/^mermaid-.+/),
            newCreated: null,
        },
    };
}
