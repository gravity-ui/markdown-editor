import type {Action, ExtensionAuto} from '@gravity-ui/markdown-editor/core';
import {columnsMinCount} from '@gravity-ui/markdown-plugin-columns';

import {WColumnsItemNodeView} from './ColumnsItemNodeView';
import {WColumnsNodeView} from './ColumnsNodeView';
import {ColumnsSpecs, columnsItemNodeName, columnsNodeName} from './ColumnsSpecs';
import {insertColumns} from './commands';
import {insertColumnsAction} from './const';
import {columnsTooltipPlugin} from './plugins/ColumnsTooltipPlugin';
import {columnsWidthsPlugin} from './plugins/ColumnsWidthsPlugin';

import '@gravity-ui/markdown-plugin-columns/styles.css';

const countOf = (attrs?: Record<string, unknown>) =>
    typeof attrs?.count === 'number' ? attrs.count : columnsMinCount;

export const Columns: ExtensionAuto = (builder) => {
    builder
        .use(ColumnsSpecs)
        .addNodeView(columnsNodeName, () => (node) => new WColumnsNodeView(node))
        .addNodeView(
            columnsItemNodeName,
            () => (node, view, getPos) => new WColumnsItemNodeView(node, view, getPos),
        )
        .addPlugin(columnsWidthsPlugin)
        .addPlugin(columnsTooltipPlugin)
        .addAction(insertColumnsAction, () => ({
            isEnable: (state, _dispatch, _view, attrs) => insertColumns(countOf(attrs))(state),
            run: (state, dispatch, _view, attrs) => insertColumns(countOf(attrs))(state, dispatch),
        }));
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [insertColumnsAction]: Action<{count: number}>;
        }
    }
}
