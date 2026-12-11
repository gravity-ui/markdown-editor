import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';

const require = createRequire(import.meta.url);
const entry = '@gravity-ui/markdown-editor-yfm-html-block-extension/markup';

for (const [format, load] of [
    ['ESM', () => import(entry)],
    ['CJS', () => require(entry)],
]) {
    test(`should load the ${format} markup entry without a DOM or style loader`, async () => {
        const markup = await load();
        assert.equal(typeof markup.insertYfmHtmlBlock, 'function');
        assert.equal(typeof markup.yfmHtmlBlockItemMarkup.exec, 'function');
        assert.equal(markup.toolbarYfmHtmlBlockItem.markup, markup.yfmHtmlBlockItemMarkup);
        assert.equal('wysiwyg' in markup.toolbarYfmHtmlBlockItem, false);
    });
}
