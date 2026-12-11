import assert from 'node:assert/strict';
import path from 'node:path';
import {test} from 'node:test';

import {build} from 'esbuild';

const packageDir = path.resolve(import.meta.dirname, '../..');
const fallback = path.join(packageDir, 'tests/esbuild-test/node-module-alias-fallback.js');
const entries = [
    '_/bundle/wysiwyg/useWysiwygCore.js',
    '_/bundle/markup/useMarkupCore.js',
    'wysiwyg',
    'wysiwyg/core',
    'wysiwyg/extensions',
    'wysiwyg/extensions/specs',
    'wysiwyg/utils',
    'wysiwyg/react-utils',
    'wysiwyg/toolbars',
    'markup',
    'markup/commands',
    'markup/utils',
    'markup/toolbars',
    'common',
    'common/utils',
    'common/react-utils',
    'common/forms',
    'common/toolbar',
    'i18n',
];
const wysiwyg = /(?:^|\/)build\/(?:esm|cjs)\/(?:pm|wysiwyg)\/|\/node_modules\/prosemirror-/;
const markup =
    /(?:^|\/)build\/(?:esm|cjs)\/(?:cm|markup)\/|\/node_modules\/(?:@codemirror\/|codemirror\/)/;
const bundle = /(?:^|\/)build\/(?:esm|cjs)\/bundle\/(.+)$/;
const react = /\/node_modules\/(?:react|react-dom|@gravity-ui\/uikit)\//;
const wysiwygControllerFiles = new Set([
    'wysiwyg-preset.js',
    'MarkupManager.js',
    'config/dynamicModifiers.js',
    'toolbars/contextual.js',
    'toolbars/createToolbarConfig.js',
    'toolbars/flattenPreset.js',
]);

for (const format of ['esm', 'cjs']) {
    for (const entry of entries) {
        const name = '@gravity-ui/markdown-editor/' + entry;
        test(`should isolate the ${format} ${entry} entry without tree shaking`, async () => {
            const {metafile} = await build({
                absWorkingDir: packageDir,
                stdin: {
                    contents:
                        format === 'esm'
                            ? `export * from '${name}';`
                            : `module.exports = require('${name}');`,
                    resolveDir: packageDir,
                },
                bundle: true,
                tsconfigRaw: {},
                treeShaking: false,
                ignoreAnnotations: true,
                platform: 'browser',
                format,
                alias: {fs: fallback, path: fallback, process: fallback, stream: fallback},
                external: ['*.woff', '*.woff2', '*.eot', '*.ttf'],
                outfile: 'consumer.js',
                metafile: true,
                write: false,
            });

            const mode = entry.replace(/^_\/bundle\//, '').split('/')[0];
            const forbidden = [];
            if (mode !== 'wysiwyg') forbidden.push(wysiwyg);
            if (mode !== 'markup') forbidden.push(markup);
            if (entry.endsWith('/utils') || entry === 'wysiwyg/extensions/specs') {
                forbidden.push(react, /\.css$/i);
            }
            if (entry === 'wysiwyg/extensions/specs') forbidden.push(/nodeview/i);
            const inputs = Object.keys(metafile.inputs);
            assert.ok(
                inputs.some((input) => input.startsWith(`build/${format}/`)),
                name,
            );
            assert.ok(
                !inputs.some((input) =>
                    input.startsWith(`build/${format === 'esm' ? 'cjs' : 'esm'}/`),
                ),
                name,
            );
            const unexpected = inputs.filter((input) => {
                const bundleFile = bundle.exec(input)?.[1];
                if (bundleFile) {
                    if (!entry.startsWith('_/bundle/')) return true;
                    return !isControllerFile(mode, bundleFile);
                }
                return forbidden.some((pattern) => pattern.test(input));
            });
            assert.deepEqual(unexpected, []);
        });
    }
}

function isControllerFile(mode, file) {
    return (
        file.startsWith(mode + '/') ||
        file.startsWith('shared/') ||
        file === 'emoji.js' ||
        (mode === 'wysiwyg' && wysiwygControllerFiles.has(file))
    );
}
