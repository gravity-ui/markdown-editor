import {MarkupHelpers} from '@gravity-ui/markdown-editor';
import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state';

const item = ':::columns-item\n\n:::';

export const insertColumns =
    (count: number): StateCommand =>
    ({state, dispatch}) => {
        const markup = [':::columns', ...Array(count).fill(item), ':::'].join('\n');
        dispatch(state.update(MarkupHelpers.replaceOrInsertAfter(state, markup)));
        return true;
    };
