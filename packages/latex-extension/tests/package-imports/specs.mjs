import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';

const require = createRequire(import.meta.url);

const markup = 'Inline $x$\n\n$$y\n$$\n\n';

for (const [format, load] of [
    ['ESM', (name) => import(name)],
    ['CJS', async (name) => require(name)],
]) {
    test(`should parse and serialize with ${format} specs without a DOM`, async () => {
        const specs = await load('@gravity-ui/markdown-editor-latex-extension/specs');
        const {ExtensionsManager} = await load('@gravity-ui/markdown-editor/core');
        const {BaseSchemaSpecs} = await load('@gravity-ui/markdown-editor/specs');

        assert.equal(typeof globalThis.document, 'undefined');

        const {markupParser, serializer} = new ExtensionsManager({
            extensions: (builder) =>
                builder.use(BaseSchemaSpecs, {}).use(specs.LatexSpecsExtension),
        }).buildDeps();

        const doc = markupParser.parse(markup);
        assert.equal(doc.child(0).child(1).type.name, specs.LatexNodeName.Inline);
        assert.equal(doc.child(1).type.name, specs.LatexNodeName.Block);
        assert.equal(serializer.serialize(doc), markup);
    });
}
