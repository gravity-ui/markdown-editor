import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {cwd, execPath} from 'node:process';
import {test} from 'node:test';

import {build} from 'esbuild';

const require = createRequire(import.meta.url);
const packageName = '@gravity-ui/markdown-editor-yfm-mermaid-extension';

for (const [format, load] of [
    ['ESM', (entry) => import(entry)],
    ['CJS', (entry) => require(entry)],
]) {
    test(`should expose both modes from the ${format} root entry`, async () => {
        const loadRoot =
            format === 'ESM'
                ? `import * as api from '${packageName}';`
                : `const api = require('${packageName}');`;
        const contents = `${loadRoot}
            const assert = require('node:assert/strict');
            assert.equal(typeof api.Mermaid, 'function');
            assert.equal(typeof api.insertMermaidDiagram, 'function');
            assert.equal(typeof api.toolbarMermaidItem.wysiwyg.exec, 'function');
            assert.equal(typeof api.toolbarMermaidItem.markup.exec, 'function');
        `;
        const {metafile, outputFiles} = await build({
            stdin: {contents, resolveDir: cwd()},
            bundle: true,
            platform: 'node',
            format: 'cjs',
            outfile: 'consumer.cjs',
            metafile: true,
            write: false,
            external: ['*.woff', '*.woff2', '*.ttf', '*.eot'],
        });
        assert.ok(metafile.inputs[`build/${format.toLowerCase()}/index.js`]);
        const js = outputFiles.find((file) => file.path.endsWith('.cjs'));
        execFileSync(execPath, ['--input-type=commonjs'], {input: js.contents});
    });

    test(`should load the ${format} markup entry without a DOM or CSS loader`, async () => {
        assert.equal(typeof globalThis.document, 'undefined');
        const {insertMermaidDiagram, toolbarMermaidItem} = await load(packageName + '/markup');
        assert.equal(typeof insertMermaidDiagram, 'function');
        assert.equal(typeof toolbarMermaidItem.markup.exec, 'function');
        assert.equal('wysiwyg' in toolbarMermaidItem, false);
    });

    for (const [mode, excluded] of [
        ['markup', /prosemirror-|\/wysiwyg\//],
        ['wysiwyg', /@codemirror\/|\/markup\//],
    ]) {
        test(`should bundle the ${format} ${mode} entry without the other editor mode`, async () => {
            const entry = packageName + '/' + mode;
            const contents =
                format === 'ESM'
                    ? `export * from '${entry}';`
                    : `module.exports = require('${entry}');`;
            const {metafile} = await build({
                stdin: {contents, resolveDir: cwd()},
                bundle: true,
                outfile: 'consumer.js',
                metafile: true,
                write: false,
                external: ['*.woff', '*.woff2', '*.ttf', '*.eot'],
            });

            for (const [fileName, output] of Object.entries(metafile.outputs)) {
                if (mode === 'markup') assert.doesNotMatch(fileName, /\.css$/);
                for (const [file, input] of Object.entries(output.inputs)) {
                    if (input.bytesInOutput > 0) assert.doesNotMatch(file, excluded);
                }
            }
        });
    }
}
