import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {cwd} from 'node:process';
import {test} from 'node:test';

import {build} from 'esbuild';

const require = createRequire(import.meta.url);
const packageName = '@gravity-ui/markdown-editor-yfm-quote-link-extension';

for (const [format, load] of [
    ['ESM', (entry) => import(entry)],
    ['CJS', (entry) => require(entry)],
]) {
    test(`should insert a quote link through the ${format} markup entry without a DOM`, async () => {
        const {EditorState} = await load('@gravity-ui/markdown-editor/cm/state.js');
        const {insertBlockquoteLink, toolbarQuoteLinkItem} = await load(packageName + '/markup');
        const state = EditorState.create();
        let markup;

        assert.equal(
            insertBlockquoteLink({
                state,
                dispatch: (tr) => {
                    markup = tr.state.doc.toString();
                },
            }),
            true,
        );
        assert.equal(markup, '> [link](url "title"){data-quotelink=true}\n> \n> ');
        assert.equal('wysiwyg' in toolbarQuoteLinkItem, false);
    });

    for (const [mode, excluded] of [
        ['root', null],
        ['markup', /prosemirror-|\/wysiwyg\//],
        ['wysiwyg', /@codemirror\/|\/markup\//],
    ]) {
        test(`should bundle the ${format} ${mode} entry`, async () => {
            const entry = mode === 'root' ? packageName : packageName + '/' + mode;
            const contents =
                format === 'ESM'
                    ? `export * from '${entry}';`
                    : `module.exports = require('${entry}');`;
            const {metafile} = await build({
                stdin: {contents, resolveDir: cwd()},
                bundle: true,
                outfile: 'consumer.js',
                metafile: true,
                write: false,
                external: ['*.woff', '*.woff2', '*.ttf', '*.eot'],
            });

            for (const [fileName, output] of Object.entries(metafile.outputs)) {
                if (mode === 'markup') assert.doesNotMatch(fileName, /\.css$/);
                if (excluded) {
                    for (const [file, input] of Object.entries(output.inputs)) {
                        if (input.bytesInOutput > 0) assert.doesNotMatch(file, excluded);
                    }
                }
            }
        });
    }
}
