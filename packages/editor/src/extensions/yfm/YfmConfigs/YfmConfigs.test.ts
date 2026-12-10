import MarkdownIt from 'markdown-it';
import Token from 'markdown-it/lib/token';
import {describe, expect, it} from 'vitest';

import {ExtensionsManager} from '#core';

import {BaseSchemaSpecs} from '../../base/specs';

import {YfmConfigsSpecs} from './YfmConfigsSpecs';

describe('YfmConfigs extension', () => {
    it.each(['markupParser', 'textParser'] as const)('should ignore lint tokens in %s', (name) => {
        const deps = createDeps();
        const markup = 'before\n\nafter';
        const tokens = new MarkdownIt().parse(markup, {});
        const lint = new Token('__yfm_lint', '', 0);
        lint.content = 'lint message';
        tokens.splice(3, 0, lint);

        const doc = deps[name].parse(tokens);

        expect(doc.toJSON()).toEqual(deps[name].parse(markup).toJSON());
        expect(deps.serializer.serialize(doc)).toBe(markup);
    });

    it('should keep generic attributes as text in both parsers', () => {
        const {markupParser, textParser, serializer} = createDeps();
        const markup = 'text{#anchor .custom}';

        for (const parser of [markupParser, textParser]) {
            const doc = parser.parse(markup);
            expect(doc.textContent).toBe(markup);
            expect(serializer.serialize(doc)).toBe('text\\{#anchor .custom\\}');
        }
    });
});

function createDeps() {
    return new ExtensionsManager({
        extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(YfmConfigsSpecs, {}),
    }).buildDeps();
}
