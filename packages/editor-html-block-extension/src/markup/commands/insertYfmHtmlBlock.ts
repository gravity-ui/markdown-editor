import {MarkupHelpers} from '@gravity-ui/markdown-editor';
import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state';

export const insertYfmHtmlBlock: StateCommand = ({state, dispatch}) => {
    const markup = `::: html

<div>Add HTML code here</div>

:::`;

    const tr = MarkupHelpers.replaceOrInsertAfter(state, markup);
    dispatch(state.update(tr));
    return true;
};
