import {MarkupHelpers} from '@gravity-ui/markdown-editor';
import type {Command} from '@gravity-ui/markdown-editor/cm/view';

import {formatEditorBlock} from '../../grammar';

export const insertEditorBlock: Command = (view) => {
    view.dispatch(MarkupHelpers.replaceOrInsertAfter(view.state, formatEditorBlock('')));
    return true;
};
