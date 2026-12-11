import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {test} from 'node:test';

import {build} from 'esbuild';

const consumers = {
    esm: `
        import {configure} from '@gravity-ui/uikit';
        import {i18n as t} from '@gravity-ui/markdown-editor/_/i18n/bundle/index.js';
        configure({lang: 'ru'});
        export default t('settings_label');
    `,
    cjs: `
        const {configure} = require('@gravity-ui/uikit');
        const {i18n: t} = require('@gravity-ui/markdown-editor/_/i18n/bundle/index.js');
        configure({lang: 'ru'});
        module.exports = t('settings_label');
    `,
};

test('should share the UIKit language with the built editor', async (t) => {
    const localBuild = mkdtempSync(path.join(tmpdir(), 'markdown-editor-i18n-'));
    t.after(() => rmSync(localBuild, {recursive: true, force: true}));

    for (const [format, contents] of Object.entries(consumers)) {
        await t.test(`should translate through the ${format} entry`, async () => {
            const outfile = path.join(localBuild, `${format}.mjs`);
            await build({
                bundle: true,
                format: 'esm',
                platform: 'browser',
                outfile,
                loader: {'.css': 'empty'},
                stdin: {contents, resolveDir: path.join(import.meta.dirname, '../..')},
            });
            const {default: label} = await import(outfile);
            assert.equal(label, 'Настройки');
        });
    }
});
