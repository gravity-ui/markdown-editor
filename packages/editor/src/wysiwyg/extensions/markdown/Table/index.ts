import type {Action, ExtensionAuto} from '#core';
import {goToNextCell} from 'src/wysiwyg/utils/table';

import {TableSpecs} from './TableSpecs';
import {createTableAction, deleteTableAction} from './actions/tableActions';
import * as TableActions from './actions/tableActions';
import {moveToNextRowCommand, preventRequiredRowDeletion} from './commands';
import {TableNode} from './const';
import {createMarkdownTableGeometry} from './geometry';
import * as TableHelpers from './helpers';
import {markdownTableMatrix} from './matrix';
import {tableCellContextPlugin} from './plugins/TableCellContextPlugin';
import {
    markdownTableHtmlPastePlugin,
    markdownTableHtmlPasteRule,
} from './plugins/markdownTableHtmlPastePlugin';
import {
    markdownTablePastePlugin,
    parsePipedMarkdownTable,
} from './plugins/markdownTablePastePlugin';

export {TableHelpers, TableActions};
export {TableNode, TableAttrs, CellAlign as TableCellAlign} from './const';

export const Table: ExtensionAuto = (builder) => {
    builder.use(TableSpecs);
    builder.context.set('parseClipboardTableText', parsePipedMarkdownTable);
    builder.overrideNodeSpec(TableNode.Table, (spec) => ({
        ...spec,
        tableGeometry: createMarkdownTableGeometry,
        tableMatrix: markdownTableMatrix,
        parseDOM: builder.context.get('tableCellSelection')
            ? [markdownTableHtmlPasteRule, ...(spec.parseDOM ?? [])]
            : spec.parseDOM,
    }));

    builder.addKeymap(() => ({
        Tab: goToNextCell('next'),
        'Shift-Tab': goToNextCell('prev'),
        Enter: moveToNextRowCommand,
        'Shift-Enter': moveToNextRowCommand,
    }));
    // Keep required rows before the shared cell deletion keymap runs.
    builder.addKeymap(
        () => ({
            Backspace: preventRequiredRowDeletion,
            Delete: preventRequiredRowDeletion,
            'Mod-Backspace': preventRequiredRowDeletion,
            'Mod-Delete': preventRequiredRowDeletion,
        }),
        builder.Priority.VeryHigh + 1,
    );

    builder.addAction('createTable', createTableAction);
    builder.addAction('deleteTable', () => deleteTableAction);
    builder.addPlugin(tableCellContextPlugin);
    builder.addPlugin(markdownTablePastePlugin, builder.Priority.High);
    builder.addPlugin(
        () => (builder.context.get('tableCellSelection') ? markdownTableHtmlPastePlugin() : []),
        builder.Priority.Lowest,
    );
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            createTable: Action;
            deleteTable: Action;
        }
    }
}
