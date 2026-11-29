import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {cwd} from 'node:process';
import {test} from 'node:test';

import {build} from 'esbuild';

const require = createRequire(import.meta.url);

export function checkImports(path, excluded, check) {
    const entry = '@gravity-ui/markdown-editor-example-extension' + (path ? '/' + path : '');
    for (const format of ['import', 'require']) {
        test('should load ' + (path || 'root') + ' with ' + format, async () => {
            const esm = format === 'import';
            const resolved = esm ? import.meta.resolve(entry) : require.resolve(entry);
            assert.ok(resolved.includes(esm ? '/build/esm/' : '/build/cjs/'));
            check(esm ? await import(entry) : require(entry));
            if (!excluded) return;
            const {metafile} = await build({
                stdin: {
                    contents: esm
                        ? `export * from '${entry}';`
                        : `module.exports = require('${entry}');`,
                    resolveDir: cwd(),
                },
                bundle: true,
                platform: 'node',
                write: false,
                metafile: true,
            });
            for (const input of Object.keys(metafile.inputs)) assert.doesNotMatch(input, excluded);
        });
    }
}
