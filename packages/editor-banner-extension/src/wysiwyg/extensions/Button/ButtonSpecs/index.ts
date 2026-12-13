import type {ExtensionAuto} from '@gravity-ui/markdown-editor/wysiwyg/core';

import {ButtonParserSpecs} from './parser';
import {ButtonSchemaSpecs} from './schema';
import {ButtonSerializerSpecs} from './serializer';
export {ButtonNodeAttr, buttonNodeName, buttonNodeType} from './const';
export {isButton} from './utils';
export const ButtonSpecs: ExtensionAuto = (builder) => {
    builder.use(ButtonSchemaSpecs).use(ButtonParserSpecs).use(ButtonSerializerSpecs);
};
