import type {ExtensionAuto} from '@gravity-ui/markdown-editor/core';

import {ColumnsParserSpecs} from './parser';
import {ColumnsSchemaSpecs} from './schema';
import {ColumnsSerializerSpecs} from './serializer';

export {columnsItemNodeName, columnsItemNodeType, columnsNodeName, columnsNodeType} from './const';

export const ColumnsSpecs: ExtensionAuto = (builder) => {
    builder.use(ColumnsSchemaSpecs).use(ColumnsParserSpecs).use(ColumnsSerializerSpecs);
};
