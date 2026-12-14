import type {ExtensionAuto} from '#core';
import {
    tableCellSelectionPlugin,
    tableCellSelectionTextKeymap,
} from 'src/wysiwyg/utils/table/cell-selection/plugin';

export {TableCellSelection} from 'src/wysiwyg/utils/table/cell-selection/selection';

export const TableCellSelectionExtension: ExtensionAuto = (builder) => {
    builder.context.set('tableCellSelection', true);
    builder.addPlugin(tableCellSelectionPlugin, builder.Priority.VeryHigh);
    // Run after list keymaps and before table keymaps.
    builder.addPlugin(tableCellSelectionTextKeymap, builder.Priority.Medium + 1);
};

declare global {
    namespace WysiwygEditor {
        interface Context {
            tableCellSelection?: boolean;
        }
    }
}
