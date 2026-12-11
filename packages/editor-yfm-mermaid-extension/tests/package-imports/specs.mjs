import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';

const require = createRequire(import.meta.url);

const markup = '```mermaid\ngraph TD\n```\n';

for (const [format, load] of [
    ['ESM', (name) => import(name)],
    ['CJS', async (name) => require(name)],
]) {
    test(`should parse and serialize with ${format} specs without a DOM`, async () => {
        const specs = await load('@gravity-ui/markdown-editor-yfm-mermaid-extension/wysiwyg/specs');
        const {ExtensionsManager} = await load('@gravity-ui/markdown-editor/wysiwyg/core');
        const {BaseSchemaSpecs} = await load(
            '@gravity-ui/markdown-editor/wysiwyg/extensions/specs',
        );

        assert.equal(typeof globalThis.document, 'undefined');

        const {markupParser, serializer} = new ExtensionsManager({
            extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(specs.MermaidSpecs, {}),
        }).buildDeps();

        const doc = markupParser.parse(markup);
        assert.equal(doc.firstChild.type.name, specs.mermaidNodeName);
        assert.equal(serializer.serialize(doc), markup);
    });
}
