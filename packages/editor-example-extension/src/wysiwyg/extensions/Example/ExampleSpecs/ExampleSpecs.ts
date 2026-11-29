import type {ExtensionAuto} from '@gravity-ui/markdown-editor/core';
import {examplePlugin, exampleTokenName} from '@gravity-ui/markdown-plugin-example';

import {exampleNodeName} from './const';
import {exampleParser} from './parser';
import {exampleSchema} from './schema';
import {serializeExample} from './serializer';

export const ExampleSpecs: ExtensionAuto = (builder) => {
    builder
        .configureMd((md) => md.use(examplePlugin))
        .addNodeSpec(exampleNodeName, () => exampleSchema)
        .addMarkdownTokenParserSpec(exampleTokenName, () => exampleParser)
        .addNodeSerializerSpec(exampleNodeName, () => serializeExample);
};
