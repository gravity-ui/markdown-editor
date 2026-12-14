import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';

const require = createRequire(import.meta.url);

const packageName = '@gravity-ui/markdown-editor-yfm-page-constructor-extension';

for (const [format, load] of [
    ['ESM', (name) => import(name)],
    ['CJS', require],
]) {
    test(`should load the ${format} specs without a DOM`, async () => {
        const {YfmPageConstructorSpecsExtension, yfmPageConstructorNodeName} = await load(
            packageName + '/wysiwyg/specs',
        );
        assert.equal(typeof YfmPageConstructorSpecsExtension, 'function');
        assert.equal(YfmPageConstructorSpecsExtension.NodeName, yfmPageConstructorNodeName);
    });
}

for (const path of ['/configs', '/specs']) {
    test(`should reject the legacy ${path} entry`, () => {
        const error = {code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'};
        assert.throws(() => import.meta.resolve(packageName + path), error);
        assert.throws(() => require.resolve(packageName + path), error);
    });
}
