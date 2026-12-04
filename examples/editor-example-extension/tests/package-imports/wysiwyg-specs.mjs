import assert from 'node:assert/strict';

import {checkImports} from './helpers/checkImports.mjs';

checkImports('wysiwyg/specs', /@codemirror|\/(?:markup|toolbar|react|react-dom)\//, (api) => {
    assert.equal(api.exampleNodeName, 'example');
    assert.equal(typeof api.ExampleSpecs, 'function');
});
