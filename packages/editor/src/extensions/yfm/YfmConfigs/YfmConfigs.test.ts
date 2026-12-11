import MarkdownIt from 'markdown-it';
import {describe, expect, it, onTestFinished} from 'vitest';

import {ExtensionsManager, WysiwygEditor} from '#core';

import {BaseSchemaSpecs} from '../../base/specs';

import {YfmConfigsSpecs} from './YfmConfigsSpecs';

import {YfmConfigs} from './index';

describe('YfmConfigs extension', () => {
    it('should apply the default YFM classes to the editor', () => {
        const editor = new WysiwygEditor({
            extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(YfmConfigs, {}),
        });
        onTestFinished(() => editor.destroy());

        expect([...editor.dom.classList]).toEqual(
            expect.arrayContaining(['yfm', 'yfm-editor', 'yfm_no-list-reset']),
        );
    });

    it('should apply custom modifiers and mix classes when list reset is enabled', () => {
        const editor = new WysiwygEditor({
            extensions: (builder) =>
                builder.use(BaseSchemaSpecs, {}).use(YfmConfigs, {
                    mods: {'no-list-reset': false, 'links-visited': true, density: 'compact'},
                    mix: 'custom',
                }),
        });
        onTestFinished(() => editor.destroy());

        expect([...editor.dom.classList]).toEqual(
            expect.arrayContaining(['yfm_links-visited', 'yfm_density_compact', 'custom']),
        );
        expect(editor.dom.classList.contains('yfm_no-list-reset')).toBe(false);
    });

    it.each(['markupParser', 'textParser'] as const)('should ignore lint tokens in %s', (name) => {
        const deps = createDeps();
        const markup = 'before\n\nafter';
        const tokens = new MarkdownIt().parse(markup, {});
        const lint = new MarkdownIt.Token('__yfm_lint', '', 0);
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
