import {globSync} from 'node:fs';
import {resolve} from 'node:path';

import {series, task} from '@markdown-editor/gulp-tasks';
import {registerBuildTasks} from '@markdown-editor/gulp-tasks/build';
import {build} from 'esbuild';

import pkg from './package.json' with {type: 'json'};

registerBuildTasks({
    version: pkg.version,
    buildDir: resolve('build'),
    nodeModulesDir: resolve(import.meta.dirname, 'node_modules'),
    esmSideEffects: ['*.css'],
});

task(
    'build',
    series('build', () =>
        build({
            // Native ESM imports need the JSON dictionaries bundled with each keyset.
            entryPoints: globSync('src/i18n/*/i18n.ts'),
            outbase: 'src/i18n',
            outdir: 'build/esm/i18n',
            format: 'esm',
            bundle: true,
            packages: 'external',
            sourcemap: true,
        }),
    ),
);

task('default', series('clean', 'build'));
