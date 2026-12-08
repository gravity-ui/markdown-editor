import type {ExtensionAuto} from '@gravity-ui/markdown-editor/core';
import {
    columnsAttrs,
    columnsClassName,
    columnsDefaults,
    columnsFromAttrs,
    columnsItemAttrs,
    columnsItemClassName,
    columnsItemDefaults,
    columnsItemFromAttrs,
} from '@gravity-ui/markdown-plugin-columns';

import {i18n} from '../../../../i18n';

import {columnsItemNodeName, columnsNodeName} from './const';

export const ColumnsSchemaSpecs: ExtensionAuto = (builder) => {
    const placeholder = builder.context.get('placeholder')?.[columnsItemNodeName];

    builder.addNodeSpec(columnsNodeName, () => ({
        group: 'block',
        content: `${columnsItemNodeName}+`,
        isolating: true,
        complex: 'root',
        allowSelection: true,
        selectAll: 'node',
        attrs: {
            'bg-color': {default: columnsDefaults['bg-color']},
        },
        parseDOM: [
            {
                tag: `div.${columnsClassName}`,
                getAttrs: (dom) => columnsFromAttrs((name) => dom.getAttribute(name)),
            },
        ],
        toDOM: (node) => [
            'div',
            columnsAttrs(
                node.attrs,
                node.children.map((item) => item.attrs),
            ),
            0,
        ],
    }));

    builder.addNodeSpec(columnsItemNodeName, () => ({
        content: 'block+',
        isolating: true,
        complex: 'leaf',
        draggable: true,
        selectAll: 'content',
        attrs: {
            width: {default: null},
            'bg-color': {default: columnsItemDefaults['bg-color']},
            valign: {default: columnsItemDefaults.valign},
        },
        placeholder: {content: placeholder ?? (() => i18n('placeholder')), alwaysVisible: true},
        parseDOM: [
            {
                tag: `div.${columnsItemClassName}`,
                getAttrs: (dom) => columnsItemFromAttrs((name) => dom.getAttribute(name)),
            },
        ],
        toDOM: (node) => ['div', columnsItemAttrs(node.attrs, node.attrs.width ?? 1), 0],
    }));
};
