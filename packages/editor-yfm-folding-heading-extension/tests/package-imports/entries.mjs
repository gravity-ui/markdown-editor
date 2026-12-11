import assert from 'node:assert/strict';
import {cwd} from 'node:process';
import {test} from 'node:test';

import {build} from 'esbuild';

const packageName = '@gravity-ui/markdown-editor-yfm-folding-heading-extension';

for (const entry of [packageName, packageName + '/wysiwyg']) {
    for (const format of ['esm', 'cjs']) {
        test(`should bundle ${entry} as ${format} without markup mode`, async () => {
            const contents =
                format === 'esm'
                    ? `export * from '${entry}';`
                    : `module.exports = require('${entry}');`;
            const {metafile} = await build({
                stdin: {contents, resolveDir: cwd()},
                bundle: true,
                format,
                outfile: 'consumer.js',
                metafile: true,
                write: false,
                external: ['*.woff', '*.woff2', '*.ttf', '*.eot'],
            });

            for (const output of Object.values(metafile.outputs)) {
                for (const [file, input] of Object.entries(output.inputs)) {
                    if (input.bytesInOutput > 0)
                        assert.doesNotMatch(file, /@codemirror\/|\/markup\//);
                }
            }
        });
    }
}
