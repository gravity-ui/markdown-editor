import type {ExtensionAuto} from '@gravity-ui/markdown-editor/core';
import {
    columnsFromAttrs,
    columnsItemFromAttrs,
    columnsItemTokenName,
    columnsPlugin,
    columnsTokenName,
} from '@gravity-ui/markdown-plugin-columns';

import {columnsItemNodeName, columnsNodeName} from './const';

export const ColumnsParserSpecs: ExtensionAuto = (builder) => {
    builder
        .configureMd((md) => md.use(columnsPlugin))
        .addMarkdownTokenParserSpec(columnsTokenName, () => ({
            name: columnsNodeName,
            type: 'block',
            getAttrs: (token) => columnsFromAttrs((name) => token.attrGet(name)),
        }))
        .addMarkdownTokenParserSpec(columnsItemTokenName, () => ({
            name: columnsItemNodeName,
            type: 'block',
            getAttrs: (token) => columnsItemFromAttrs((name) => token.attrGet(name)),
        }));
};
