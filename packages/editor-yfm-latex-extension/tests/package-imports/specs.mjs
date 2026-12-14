import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';

const require = createRequire(import.meta.url);

const packageName = '@gravity-ui/markdown-editor-yfm-latex-extension';
const markup = 'Inline $x$\n\n$$y\n$$\n\n';

for (const [format, load] of [
    ['ESM', (name) => import(name)],
    ['CJS', async (name) => require(name)],
]) {
    test(`should parse and serialize with ${format} specs without a DOM`, async () => {
        const specs = await load(packageName + '/wysiwyg/specs');
        const {ExtensionsManager} = await load('@gravity-ui/markdown-editor/wysiwyg/core');
        const {BaseSchemaSpecs} = await load(
            '@gravity-ui/markdown-editor/wysiwyg/extensions/specs',
        );

        assert.equal(typeof globalThis.document, 'undefined');

        const {markupParser, serializer} = new ExtensionsManager({
            extensions: (builder) =>
                builder.use(BaseSchemaSpecs, {}).use(specs.LatexSpecsExtension),
        }).buildDeps();

        const doc = markupParser.parse(markup);
        const inline = doc.child(0).child(1).type;
        const block = doc.child(1).type;
        assert.equal(inline.name, specs.LatexNodeName.Inline);
        assert.equal(block.name, specs.LatexNodeName.Block);
        assert.ok(inline.isInGroup('math'));
        assert.ok(block.isInGroup('math'));
        assert.equal(serializer.serialize(doc), markup);
    });
}

for (const path of ['/configs', '/specs']) {
    test(`should reject the legacy ${path} entry`, () => {
        const error = {code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'};
        assert.throws(() => import.meta.resolve(packageName + path), error);
        assert.throws(() => require.resolve(packageName + path), error);
    });
}
