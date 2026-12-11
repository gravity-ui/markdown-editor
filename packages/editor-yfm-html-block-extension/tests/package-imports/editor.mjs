import assert from 'node:assert/strict';
import {cwd} from 'node:process';
import {test} from 'node:test';

import {build} from 'esbuild';

const packageName = '@gravity-ui/markdown-editor-yfm-html-block-extension';

for (const mode of ['root', 'wysiwyg']) {
    const entry = mode === 'root' ? packageName : `${packageName}/${mode}`;

    for (const [format, contents] of [
        ['esm', `export * from '${entry}';`],
        ['cjs', `module.exports = require('${entry}');`],
    ]) {
        test(`should bundle the ${format} ${mode} entry with its node view styles`, async () => {
            const {metafile} = await build({
                stdin: {contents, resolveDir: cwd()},
                bundle: true,
                platform: 'node',
                outfile: 'consumer.js',
                write: false,
                metafile: true,
                logLevel: 'silent',
                loader: {
                    '.woff': 'dataurl',
                    '.woff2': 'dataurl',
                    '.ttf': 'dataurl',
                    '.eot': 'dataurl',
                },
            });

            const entryFile = mode === 'root' ? 'index.js' : 'wysiwyg/index.js';
            assert.ok(metafile.inputs[`build/${format}/${entryFile}`]);
            const [, css] =
                Object.entries(metafile.outputs).find(([path]) => path.endsWith('.css')) ?? [];
            assert.ok(css);
            assert.ok(
                Object.keys(css.inputs).some((path) => path.endsWith('/YfmHtmlBlockNodeView.css')),
            );
            if (mode === 'wysiwyg') {
                for (const output of Object.values(metafile.outputs)) {
                    for (const [path, {bytesInOutput}] of Object.entries(output.inputs)) {
                        if (bytesInOutput > 0) {
                            assert.doesNotMatch(
                                path,
                                /\/(?:@codemirror|cm|markup)\/|\/bundle\/Markup/,
                            );
                        }
                    }
                }
            }
        });
    }
}
