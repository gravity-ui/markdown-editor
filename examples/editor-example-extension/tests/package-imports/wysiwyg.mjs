import assert from 'node:assert/strict';

import {checkImports} from './helpers/checkImports.mjs';

checkImports('wysiwyg', /@codemirror|\/markup\//, (api) => {
    assert.equal(typeof api.Example, 'function');
    assert.ok(api.toolbarExampleItem.wysiwyg);
    assert.equal('markup' in api.toolbarExampleItem, false);
});
