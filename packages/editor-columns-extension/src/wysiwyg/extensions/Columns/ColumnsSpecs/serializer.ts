import type {ExtensionAuto, SerializerState} from '@gravity-ui/markdown-editor/core';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import {
    columnsItemStyleValues,
    columnsSectionValues,
    columnsWidths,
    isEvenWidths,
} from '@gravity-ui/markdown-plugin-columns';

import {columnsItemNodeName, columnsNodeName} from './const';

export const ColumnsSerializerSpecs: ExtensionAuto = (builder) => {
    builder.addNodeSerializerSpec(columnsNodeName, () => (state, node) => {
        writeContainer(
            state,
            node,
            `:::columns${directiveAttrs(columnsSectionValues(node.attrs))}`,
        );
    });

    builder.addNodeSerializerSpec(columnsItemNodeName, () => (state, node, parent, index) => {
        const widths = columnsWidths(parent.children.map((item) => item.attrs.width));
        const attrs = {
            ...(isEvenWidths(widths) ? undefined : {width: String(widths[index])}),
            ...columnsItemStyleValues(node.attrs),
        };
        writeContainer(state, node, `:::columns-item${directiveAttrs(attrs)}`);
    });
};

// The plugin validates the values, so they need no escaping.
function directiveAttrs(values: Record<string, string>) {
    const attrs = Object.entries(values).map(([name, value]) => `${name}="${value}"`);
    return attrs.length ? `{${attrs.join(' ')}}` : '';
}

function writeContainer(state: SerializerState, node: Node, opening: string) {
    state.write(opening);
    state.ensureNewLine();
    state.closeBlock(node);
    state.renderContent(node);
    state.write(':::');
    state.closeBlock(node);
}
