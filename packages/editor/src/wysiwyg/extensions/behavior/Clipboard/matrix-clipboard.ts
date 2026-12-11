import {closeHistory} from 'prosemirror-history';
import {Slice} from 'prosemirror-model';
import {Plugin, type Transaction} from 'prosemirror-state';
import type {EditorView} from 'prosemirror-view';

import {DataTransferType} from 'src/common/utils/clipboard';
import {getTableGeometry} from 'src/wysiwyg/utils/table/cell-selection/geometry';
import {TableCellSelection} from 'src/wysiwyg/utils/table/cell-selection/selection';
import {prepareMatrixCut} from 'src/wysiwyg/utils/table/matrix/cut';
import {findHtmlTable} from 'src/wysiwyg/utils/table/matrix/html-table';
import {prepareMatrixPaste} from 'src/wysiwyg/utils/table/matrix/paste';
import {insertPasteSlice, setPasteMeta} from 'src/wysiwyg/utils/table/matrix/paste-slice';
import {inheritMatrixSliceOrigin, readMatrixSlice} from 'src/wysiwyg/utils/table/matrix/slice';
import {getMatrixPasteTarget} from 'src/wysiwyg/utils/table/matrix/target';

import {type ClipboardPluginOptions, setClipboardData} from './clipboard';
import {readMatrixPayload, serializeMatrixSelection, tableMatrixSection} from './matrix-codec';
import {getClipboardMetadata} from './metadata';

type MatrixClipboardOptions = ClipboardPluginOptions & {
    parseTableText?: WysiwygEditor.Context['parseClipboardTableText'];
};

export function matrixClipboard(options: MatrixClipboardOptions): Plugin {
    return new Plugin({
        props: {
            handleDOMEvents: {
                copy: (view, event) => copyMatrix(view, event, options, false),
                cut: (view, event) => copyMatrix(view, event, options, true),
                paste(view, event) {
                    if (!view.editable) {
                        event.preventDefault();
                        return true;
                    }
                    const data = event.clipboardData;
                    if (!data || !getMatrixPasteTarget(view.state)) return false;
                    if (!pasteClipboardData(view, event, data, options, this)) return false;
                    event.preventDefault();
                    return true;
                },
            },
            handlePaste(view, _event, slice) {
                return pasteMatrixSlice(view, slice, options);
            },
        },
    });
}

function pasteMatrixSlice(
    view: EditorView,
    slice: Slice,
    options: MatrixClipboardOptions,
    format?: DataTransferType,
): boolean {
    if (!view.editable) return true;
    const target = getMatrixPasteTarget(view.state);
    if (!target) return false;
    const matrix = readMatrixSlice(slice);
    if (!matrix) return false;
    const transaction =
        matrix === 'invalid'
            ? null
            : prepareMatrixPaste(view.state, matrix.source, target, options.logger);
    if (transaction) dispatchMatrix(view, setPasteMeta(transaction, format));
    else if (target.kind === 'standalone' && canPasteTableNormally(slice))
        insertPasteSlice(view, slice, format);
    return true;
}

function canPasteTableNormally(slice: Slice): boolean {
    const table = slice.content.firstChild;
    if (
        slice.openStart ||
        slice.openEnd ||
        slice.content.childCount !== 1 ||
        !table?.type.spec.tableGeometry
    )
        return false;
    try {
        table.check();
        return !getTableGeometry(table);
    } catch {
        return false;
    }
}

function pasteClipboardData(
    view: EditorView,
    event: ClipboardEvent,
    data: DataTransfer,
    options: MatrixClipboardOptions,
    plugin: Plugin,
): boolean {
    const payload = getClipboardMetadata(data, tableMatrixSection);
    if (payload) {
        const slice = readMatrixPayload(
            payload,
            view.state.schema,
            options.logger,
            options.serializer,
        );
        if (slice) return pasteWithFiles(slice);
    }

    const html = data.getData(DataTransferType.Html);
    const htmlTable = findHtmlTable(
        html,
        payload || data.types.includes(DataTransferType.Yfm) ? view : undefined,
    );
    if (htmlTable?.root) return view.pasteHTML(html, event) || Boolean(payload);
    if (payload) return true;
    if (htmlTable) {
        // Mixed HTML stays together. Editor markup takes precedence for ordinary paste.
        return !data.types.includes(DataTransferType.Yfm) && view.pasteHTML(html, event);
    }
    const markup = data.getData(DataTransferType.Yfm);
    if (!markup) {
        const slice = options.parseTableText?.(
            data.getData(DataTransferType.Text),
            options.textParser,
        );
        return slice ? pasteWithFiles(slice, DataTransferType.Text) : false;
    }
    let slice: Slice;
    try {
        slice = new Slice(options.mdParser.parse(markup).content, 0, 0);
    } catch {
        return false;
    }
    return slice.content.childCount === 1 && slice.content.firstChild?.type.spec.tableMatrix
        ? pasteWithFiles(slice, DataTransferType.Yfm)
        : false;

    function pasteWithFiles(source: Slice, format?: DataTransferType) {
        let transformed = source;
        view.someProp('transformPasted', (transform) => {
            transformed = inheritMatrixSliceOrigin(
                transformed,
                transform(transformed, view, format === DataTransferType.Text),
            );
        });
        // Keep plugin order and pass the chosen format to our own handler.
        const handled = view.someProp('handlePaste', (handler) =>
            handler === plugin.props.handlePaste
                ? pasteMatrixSlice(view, transformed, options, format)
                : handler(view, event, transformed),
        );
        if (!handled) insertPasteSlice(view, transformed, format);
        if (options.pasteFileHandler && data.files.length) {
            event.preventDefault();
            for (const file of Array.from(data.files)) options.pasteFileHandler(file);
        }
        return true;
    }
}

function copyMatrix(
    view: EditorView,
    event: ClipboardEvent,
    options: MatrixClipboardOptions,
    cut: boolean,
): boolean {
    const {selection} = view.state;
    if (!(selection instanceof TableCellSelection)) return false;
    event.preventDefault();
    if ((cut && !view.editable) || !event.clipboardData) return true;
    try {
        const result = serializeMatrixSelection(selection, view, options.serializer);
        if (!result) return true;
        const transaction = cut ? prepareMatrixCut(view.state, selection) : null;
        if (cut && !transaction) return true;
        setClipboardData(event.clipboardData, result);
        if (transaction && (transaction.docChanged || !transaction.selection.eq(selection))) {
            dispatchMatrix(view, transaction.setMeta('uiEvent', 'cut'));
        }
    } catch {
        options.logger.warn('Cannot copy table matrix', {operation: cut ? 'cut' : 'copy'});
    }
    return true;
}

function dispatchMatrix(view: EditorView, transaction: Transaction): void {
    // Keep this operation separate from earlier edits in undo history.
    view.dispatch(closeHistory(transaction.scrollIntoView()));
    // Close the group after all appended changes, before the next edit.
    // This empty transaction adds no undo step but calls onChange again.
    view.dispatch(closeHistory(view.state.tr));
}
