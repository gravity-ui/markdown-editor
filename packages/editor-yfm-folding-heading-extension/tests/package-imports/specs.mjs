import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';

const require = createRequire(import.meta.url);

const specsEntry = '@gravity-ui/markdown-editor-yfm-folding-heading-extension/wysiwyg/specs';
const markup = '##+ Section {#anchor}';

for (const [format, load] of [
    ['ESM', (name) => import(name)],
    ['CJS', async (name) => require(name)],
]) {
    test(`should parse and serialize with ${format} specs without a DOM`, async () => {
        const specs = await load(specsEntry);
        const {ExtensionsManager} = await load('@gravity-ui/markdown-editor/wysiwyg/core');
        const {BaseSchemaSpecs, YfmHeadingSpecs} = await load(
            '@gravity-ui/markdown-editor/wysiwyg/extensions/specs',
        );

        assert.equal(typeof globalThis.document, 'undefined');
        assert.equal(specs.FoldingHeadingAttr.Folding, 'folded');

        const {markupParser, serializer} = new ExtensionsManager({
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(YfmHeadingSpecs, {})
                    .use(specs.FoldingHeadingSpecs),
        }).buildDeps();

        const doc = markupParser.parse(markup);
        assert.equal(doc.firstChild.attrs[specs.FoldingHeadingAttr.Folding], true);
        assert.equal(serializer.serialize(doc), markup);
    });
}

for (const callback of ['getAttrs', 'attrs']) {
    test(`should preserve heading attributes supplied by ${callback}(token)`, () => {
        const {ExtensionsManager} = require('@gravity-ui/markdown-editor/wysiwyg/core');
        const {
            BaseSchemaSpecs,
            YfmHeadingSpecs,
        } = require('@gravity-ui/markdown-editor/wysiwyg/extensions/specs');
        const {FoldingHeadingSpecs} = require(specsEntry);
        const {markupParser} = new ExtensionsManager({
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(YfmHeadingSpecs, {})
                    .overrideMarkdownTokenParserSpec('heading', () => ({
                        name: 'heading',
                        type: 'block',
                        [callback]: (token) => ({
                            id: 'custom',
                            level: Number(token.tag.slice(1)),
                            folded: false,
                        }),
                    }))
                    .use(FoldingHeadingSpecs),
        }).buildDeps();
        const {id, level, folded} = markupParser.parse('##+ Section').firstChild.attrs;
        assert.deepEqual({id, level, folded}, {id: 'custom', level: 2, folded: false});
    });
}
