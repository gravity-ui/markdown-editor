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

export function emittedModules(metafile) {
    return Object.entries(metafile.outputs)
        .filter(([file]) => file.endsWith('.mjs'))
        .flatMap(([, {inputs}]) =>
            Object.entries(inputs)
                .filter(([, {bytesInOutput}]) => bytesInOutput > 0)
                .map(([input]) => input),
        );
}
