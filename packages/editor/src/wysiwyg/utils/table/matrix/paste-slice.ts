import type {Slice} from 'prosemirror-model';
import type {Transaction} from 'prosemirror-state';
import type {EditorView} from 'prosemirror-view';

import type {DataTransferType} from 'src/common/utils/clipboard';
import {trackTransactionMetrics} from 'src/wysiwyg/core/utils/metrics';

export function insertPasteSlice(view: EditorView, slice: Slice, format?: DataTransferType): void {
    const single = !slice.openStart && !slice.openEnd && slice.content.childCount === 1;
    const tr = single
        ? view.state.tr.replaceSelectionWith(slice.content.child(0), false)
        : view.state.tr.replaceSelection(slice);
    view.dispatch(setPasteMeta(tr.scrollIntoView(), format));
}

export function setPasteMeta(tr: Transaction, format?: DataTransferType): Transaction {
    if (format) trackTransactionMetrics(tr, 'paste', {clipboardDataFormat: format});
    return tr.setMeta('paste', true).setMeta('uiEvent', 'paste');
}
