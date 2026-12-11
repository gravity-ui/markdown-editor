import assert from 'node:assert/strict';
import {cwd} from 'node:process';
import {test} from 'node:test';

import {build} from 'esbuild';

for (const [mode, excluded] of [
    ['markup', /prosemirror-|\/wysiwyg\//],
    ['wysiwyg', /@codemirror|\/markup\//],
]) {
    const entry = '@gravity-ui/markdown-editor-gpt-extension/' + mode;

    test(`should bundle the ${mode} entry without loading the other editor mode`, async () => {
        for (const contents of [
            `export * from '${entry}';`,
            `module.exports = require('${entry}');`,
        ]) {
            const {metafile, outputFiles} = await build({
                stdin: {contents, resolveDir: cwd()},
                bundle: true,
                platform: 'node',
                outfile: 'consumer.js',
                write: false,
                metafile: true,
                loader: {
                    '.woff': 'dataurl',
                    '.woff2': 'dataurl',
                    '.ttf': 'dataurl',
                    '.eot': 'dataurl',
                },
            });
            for (const input of Object.keys(metafile.inputs)) {
                assert.doesNotMatch(input, excluded);
            }
            const css = outputFiles.find((file) => file.path.endsWith('.css'))?.text;
            assert.ok(css, 'The entry should bundle CSS');
            assert.ok(/\.g-md-gpt-popup__content\s*\{/.test(css), 'Missing GPT popup styles');
            assert.ok(
                /\.g-md-gpt-widget-deco\s*\{[^}]*background-color:/.test(css),
                'Missing GPT selection highlight',
            );
        }
    });
}
