import type {ExtensionAuto} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {
    exampleAttrs,
    exampleMarker,
    examplePlugin,
    exampleTokenName,
} from '@gravity-ui/markdown-plugin-example';

import {exampleNodeName} from './const';

export const ExampleSpecs: ExtensionAuto = (builder) => {
    builder
        .configureMd((md) => md.use(examplePlugin))
        .addNodeSpec(exampleNodeName, () => ({
            group: 'block',
            content: 'block+',
            parseDOM: [{tag: 'div.' + exampleAttrs.class}],
            toDOM: () => ['div', exampleAttrs, 0],
        }))
        .addMarkdownTokenParserSpec(exampleTokenName, () => ({
            name: exampleNodeName,
            type: 'block',
        }))
        .addNodeSerializerSpec(exampleNodeName, () => (state, node) => {
            state.write(exampleMarker);
            state.ensureNewLine();
            state.closeBlock(node);
            state.renderContent(node);
            state.write(':::');
            state.closeBlock(node);
        });
};
