import {resolve} from 'node:path';

import {series, task} from '@markdown-editor/gulp-tasks';
import {registerBuildTasks} from '@markdown-editor/gulp-tasks/build';

import pkg from './package.json' with {type: 'json'};

registerBuildTasks({
    version: pkg.version,
    buildDir: resolve('build'),
    nodeModulesDir: resolve(import.meta.dirname, 'node_modules'),
    esmSideEffects: ['*.css'],
});

task('default', series('clean', 'build'));
