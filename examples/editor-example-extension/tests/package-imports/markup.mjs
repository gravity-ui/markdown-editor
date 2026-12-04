import assert from 'node:assert/strict';

import {checkImports} from './helpers/checkImports.mjs';

checkImports('markup', /prosemirror-|\/wysiwyg\//, (api) => {
    assert.equal(api.toolbarExampleItem.view.title(), 'Insert example');
    assert.equal(typeof api.insertExample, 'function');
    assert.ok(api.toolbarExampleItem.markup);
    assert.equal('wysiwyg' in api.toolbarExampleItem, false);
});
