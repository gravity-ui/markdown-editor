import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {build} from 'esbuild';

const nodeModuleFallback = path.join(
    import.meta.dirname,
    '../esbuild-test/node-module-alias-fallback.js',
);

export function bundle(contents, outfile, options = {}) {
    return build({
        bundle: true,
        format: 'esm',
        platform: 'browser',
        outfile,
        stdin: {contents, resolveDir: path.join(import.meta.dirname, '../..')},
        loader: {'.eot': 'dataurl', '.woff': 'dataurl', '.woff2': 'dataurl', '.ttf': 'dataurl'},
        alias: {fs: nodeModuleFallback, path: nodeModuleFallback, stream: nodeModuleFallback},
        define: {'process.env.NODE_ENV': '"production"'},
        ...options,
    });
}

export async function testConsumer(t, filename, contents, isolation) {
    const outfile = path.join(import.meta.dirname, 'build', filename);
    t.after(() => {
        fs.rmSync(outfile, {force: true});
        fs.rmSync(outfile.replace(/\.mjs$/, '.css'), {force: true});
    });
    const options = isolation && {minify: true, treeShaking: true, metafile: true};
    const {metafile} = await bundle(contents, outfile, options);
    if (isolation) {
        const emitted = emittedModules(metafile);
        assert.ok(
            emitted.some((file) => isolation.core.test(file)),
            `Missing ${isolation.core}`,
        );
        assert.deepEqual(
            emitted.filter((file) =>
                isolation.foreignModules.some((pattern) => pattern.test(file)),
            ),
            [],
            'The consumer includes modules from the other mode',
        );
    }
    return import(outfile);
}

function emittedModules(metafile) {
    return Object.entries(metafile.outputs)
        .filter(([file]) => file.endsWith('.mjs'))
        .flatMap(([, {inputs}]) =>
            Object.entries(inputs)
                .filter(([, {bytesInOutput}]) => bytesInOutput > 0)
                .map(([input]) => input),
        );
}
