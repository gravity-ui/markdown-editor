import assert from 'node:assert/strict';
import {createRequire, registerHooks} from 'node:module';
import {cwd} from 'node:process';
import {test} from 'node:test';

import {build} from 'esbuild';

const require = createRequire(import.meta.url);

export function checkImports(path, excluded, check) {
    const entry = '@gravity-ui/markdown-editor-example-extension' + (path ? '/' + path : '');
    const hasNodeView = !path || path === 'wysiwyg';
    test('should load ' + (path || 'root') + ' with import and require', async (t) => {
        if (hasNodeView) {
            const hooks = registerHooks({
                load(url, context, nextLoad) {
                    if (url.endsWith('.css'))
                        return {format: 'module', source: '', shortCircuit: true};
                    return nextLoad(url, context);
                },
            });
            t.after(() => hooks.deregister());
        }
        for (const esm of [true, false]) {
            const resolved = esm ? import.meta.resolve(entry) : require.resolve(entry);
            assert.ok(resolved.includes(esm ? '/build/esm/' : '/build/cjs/'));
            check(esm ? await import(entry) : require(entry));
            const {metafile, outputFiles} = await build({
                stdin: {
                    contents: esm
                        ? `export * from '${entry}';`
                        : `module.exports = require('${entry}');`,
                    resolveDir: cwd(),
                },
                bundle: true,
                outfile: 'consumer.js',
                write: false,
                metafile: true,
            });
            if (excluded) {
                for (const input of Object.keys(metafile.inputs))
                    assert.doesNotMatch(input, excluded);
            }
            const css = outputFiles.find((file) => file.path.endsWith('.css'));
            if (hasNodeView) assert.match(css?.text ?? '', /\.g-md-example-nodeview\s*\{/);
            else assert.equal(css, undefined);
        }
    });
}
