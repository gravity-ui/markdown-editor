import assert from 'node:assert/strict';
import {globSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const packageName = '@gravity-ui/markdown-editor';
const packageDir = path.resolve(import.meta.dirname, '../..');
const require = createRequire(import.meta.url);
const formats = {
    esm: {
        load: (entry) => import(packageName + entry),
        resolve: (entry) => fileURLToPath(import.meta.resolve(packageName + entry)),
    },
    cjs: {
        load: (entry) => require(packageName + entry),
        resolve: (entry) => require.resolve(packageName + entry),
    },
};

for (const [format, {load, resolve}] of Object.entries(formats)) {
    test(`should load each extensionless ${format} wrapper`, async () => {
        for (const prefix of ['pm', 'cm', 'md-it']) {
            const files = globSync('*.ts', {
                cwd: path.join(packageDir, 'src', prefix),
                exclude: ['*.test.ts'],
            });
            assert.ok(files.length, prefix);
            for (const file of files) {
                const entry = '/' + prefix + '/' + path.basename(file, '.ts');
                assert.equal(resolve(entry), path.join(packageDir, 'build', format, entry + '.js'));
                assert.ok(Object.keys(await load(entry)).length, entry);
            }
        }
    });

    test(`should remove legacy ${format} entry points`, () => {
        for (const entry of [
            '/core',
            '/specs',
            '/extensions',
            '/extensions/markdown/Bold/index.js',
            '/markdown-it/emoji',
        ]) {
            assert.throws(() => resolve(entry), {code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'});
        }
    });

    test(`should load the ${format} color and theme styles`, () => {
        for (const entry of ['/styles/markdown.css', '/styles/yfm-themes.css']) {
            assert.ok(readFileSync(resolve(entry)).length, entry);
        }
    });

    test(`should switch the language through the ${format} i18n entry`, async () => {
        const {configure, Lang, registerKeyset} = await load('/i18n');
        const t = registerKeyset('entry-test', {en: {title: 'Title'}, ru: {title: 'Заголовок'}});
        configure({lang: Lang.Ru});
        assert.equal(t('title'), 'Заголовок');
        configure({lang: Lang.En});
        assert.equal(t('title'), 'Title');
    });

    test(`should build and serialize a schema with the ${format} specs entry`, async () => {
        const {ExtensionsManager} = await load('/wysiwyg/core');
        const {BaseSchemaSpecs, BoldSpecs} = await load('/wysiwyg/extensions/specs');
        const {markupParser, serializer} = new ExtensionsManager({
            extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(BoldSpecs),
        }).buildDeps();

        const doc = markupParser.parse('**text**');
        assert.equal(doc.firstChild.firstChild.marks[0].type.name, 'strong');
        assert.equal(serializer.serialize(doc).trim(), '**text**');
    });
}
