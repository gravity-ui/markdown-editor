import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state';
import {replaceOrInsertAfter} from '@gravity-ui/markdown-editor/markup/utils';

export const insertYfmHtmlBlock: StateCommand = ({state, dispatch}) => {
    const markup = `::: html

<div>Add HTML code here</div>

:::`;

    const tr = replaceOrInsertAfter(state, markup);
    dispatch(state.update(tr));
    return true;
};
