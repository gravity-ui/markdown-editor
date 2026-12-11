import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {cwd} from 'node:process';
import {test} from 'node:test';

import {build} from 'esbuild';

const require = createRequire(import.meta.url);
const packageName = '@gravity-ui/markdown-editor-mermaid-extension';

for (const [format, load] of [
    ['ESM', (entry) => import(entry)],
    ['CJS', (entry) => require(entry)],
]) {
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
