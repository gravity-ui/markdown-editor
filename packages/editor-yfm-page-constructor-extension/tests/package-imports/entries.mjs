import assert from 'node:assert/strict';
import {cwd} from 'node:process';
import {test} from 'node:test';

import {build} from 'esbuild';

const packageName = '@gravity-ui/markdown-editor-yfm-page-constructor-extension';

for (const entry of [packageName, packageName + '/wysiwyg']) {
    for (const [format, contents] of [
        ['esm', `export * from '${entry}'`],
        ['cjs', `module.exports = require('${entry}')`],
    ]) {
        test(`should bundle ${entry} as ${format} without markup mode`, async () => {
            const {metafile} = await build({
                stdin: {contents, resolveDir: cwd()},
                bundle: true,
                format,
                outfile: 'consumer.js',
                metafile: true,
                write: false,
                external: ['@gravity-ui/page-constructor', '*.woff', '*.woff2', '*.ttf', '*.eot'],
            });

            for (const file of Object.keys(metafile.outputs['consumer.js'].inputs)) {
                assert.doesNotMatch(file, /@codemirror\/|\/markup\//);
            }
        });
    }
}
