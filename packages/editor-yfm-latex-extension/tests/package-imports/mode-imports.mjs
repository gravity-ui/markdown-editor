import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {cwd} from 'node:process';
import {test} from 'node:test';

import {build} from 'esbuild';

const require = createRequire(import.meta.url);
const packageName = '@gravity-ui/markdown-editor-yfm-latex-extension';

for (const [format, load] of [
    ['esm', (entry) => import(entry)],
    ['cjs', (entry) => require(entry)],
]) {
    for (const [entry, excluded] of [
        ['', null],
        ['/markup', /prosemirror-|\/wysiwyg\//],
        ['/wysiwyg', /@codemirror\/|\/markup\//],
    ]) {
        test(`should bundle the ${format} ${entry || 'root'} entry`, async () => {
            const name = packageName + entry;
            const contents =
                format === 'esm'
                    ? `export * from '${name}'`
                    : `module.exports = require('${name}')`;
            const {metafile} = await build({
                stdin: {contents, resolveDir: cwd()},
                bundle: true,
                format,
                outfile: 'consumer.js',
                metafile: true,
                write: false,
                external: ['*.woff', '*.woff2', '*.ttf', '*.eot'],
            });
            for (const [fileName, output] of Object.entries(metafile.outputs)) {
                if (entry === '/markup') assert.doesNotMatch(fileName, /\.css$/);
                if (excluded) {
                    for (const [file, input] of Object.entries(output.inputs)) {
                        if (input.bytesInOutput > 0) assert.doesNotMatch(file, excluded);
                    }
                }
            }
        });
    }

    test(`should export the formula commands from the ${format} markup entry`, async () => {
        const markup = await load(packageName + '/markup');
        assert.equal(typeof markup.wrapToLatexInline, 'function');
        assert.equal(typeof markup.wrapToLatexBlock, 'function');
    });

    test(`should expose the modern toolbar items through the ${format} configs entry`, async () => {
        const configs = await load(packageName + '/configs');
        const markup = await load(packageName + '/markup');
        assert.equal(typeof configs.latexInlineItemMarkup.exec, 'function');
        assert.equal(typeof configs.latexBlockItemMarkup.exec, 'function');
        assert.equal(configs.latexBlockItemMarkup, markup.latexBlockItemMarkup);
        assert.equal(configs.latexInlineItemMarkup, markup.latexInlineItemMarkup);
        assert.equal(typeof configs.latexInlineItemWysiwyg.exec, 'function');
        assert.equal(typeof configs.latexBlockItemWysiwyg.exec, 'function');
        assert.ok(
            configs.latexInlineItemView && configs.latexBlockItemView && configs.latexListItemView,
        );
        assert.ok(Object.keys(configs).every((key) => !/^[mw]Latex/.test(key)));
    });

    test(`should load the ${format} paste utilities without a DOM`, async () => {
        const {isLatexMode, parseLatexFormulas} = await load(packageName + '/wysiwyg/utils');
        assert.equal(isLatexMode('LaTeX'), true);
        assert.deepEqual(parseLatexFormulas('x\n\ny'), ['x', 'y']);
    });
}
