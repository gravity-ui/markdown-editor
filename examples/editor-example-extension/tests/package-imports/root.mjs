import assert from 'node:assert/strict';

import {checkImports} from './helpers/checkImports.mjs';

checkImports('', undefined, (api) => {
    assert.equal(typeof api.Example, 'function');
    assert.equal(typeof api.insertExample, 'function');
    assert.equal(api.toolbarExampleItem.view.title(), 'Insert example');
    assert.ok(api.toolbarExampleItem.wysiwyg);
    assert.ok(api.toolbarExampleItem.markup);
});
