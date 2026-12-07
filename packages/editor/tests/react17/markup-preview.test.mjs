import assert from 'node:assert/strict';
import {test} from 'node:test';

import React from 'react';

import ReactDOMServer from 'react-dom/server.js';

import {MarkupPreviewContent} from '../../build/esm/bundle/markup/preview/MarkupPreviewContent.js';

test('should render an empty preview when the renderer returns undefined in React 17', () => {
    assert.match(ReactDOMServer.version, /^17\./);
    const editor = {renderPreview: () => undefined};
    const preview = React.createElement(MarkupPreviewContent, {editor, mode: 'preview'});

    assert.equal(ReactDOMServer.renderToStaticMarkup(preview), '');
});
