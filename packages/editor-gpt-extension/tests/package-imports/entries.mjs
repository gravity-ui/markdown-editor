import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {cwd, execPath} from 'node:process';
import {test} from 'node:test';

import {build} from 'esbuild';

for (const [mode, excluded] of [
    ['', null],
    ['/markup', /prosemirror-|\/wysiwyg\//],
    ['/wysiwyg', /@codemirror|\/markup\//],
]) {
    const entry = '@gravity-ui/markdown-editor-gpt-extension' + mode;

    for (const [format, load] of [
        ['esm', `import * as api from '${entry}';`],
        ['cjs', `const api = require('${entry}');`],
    ]) {
        test(`should load the ${format} ${mode || 'root'} entry with its GPT styles`, async () => {
            const contents = `${load}
                const assert = require('node:assert/strict');
                assert.equal(typeof Reflect.get(api, 'gptExtension'), '${mode === '/markup' ? 'undefined' : 'function'}');
                assert.equal(typeof Reflect.get(api, 'mGptExtension'), '${mode === '/wysiwyg' ? 'undefined' : 'function'}');
            `;
            const {metafile, outputFiles} = await build({
                stdin: {contents, resolveDir: cwd()},
                bundle: true,
                platform: 'node',
                format: 'cjs',
                outfile: 'consumer.cjs',
                write: false,
                metafile: true,
                external: ['*.woff', '*.woff2', '*.ttf', '*.eot'],
            });
            assert.ok(metafile.inputs[`build/${format}${mode}/index.js`]);
            const js = outputFiles.find((file) => file.path.endsWith('.cjs'));
            execFileSync(execPath, ['--input-type=commonjs'], {input: js.contents});
            if (excluded) {
                for (const input of Object.keys(metafile.inputs))
                    assert.doesNotMatch(input, excluded);
            }
            const css = outputFiles.find((file) => file.path.endsWith('.css'))?.text ?? '';
            assert.match(css, /\.g-md-gpt-popup__content\s*\{/);
            assert.match(css, /\.g-md-gpt-widget-deco\s*\{[^}]*background-color:/);
        });
    }
}
