import {resolve} from 'node:path';

import {series, task} from '@markdown-editor/gulp-tasks';
import {registerBuildTasks} from '@markdown-editor/gulp-tasks/build';
import {build} from 'esbuild';

import pkg from './package.json' with {type: 'json'};

registerBuildTasks({
    version: pkg.version,
    buildDir: resolve('build'),
    nodeModulesDir: resolve(import.meta.dirname, 'node_modules'),
    esmSideEffects: [],
});

task(
    'build',
    series('build', () =>
        build({
            entryPoints: ['src/i18n/example/i18n.ts'],
            outfile: 'build/esm/i18n/example/i18n.js',
            format: 'esm',
            bundle: true,
            packages: 'external',
            sourcemap: true,
        }),
    ),
);

task('default', series('clean', 'build'));
