import type {StateCommand} from '@codemirror/state';

import {replaceOrInsertAfter, wrapPerLine} from '../utils/helpers';

export const wrapToBlockquote = wrapPerLine({beforeText: '> ', skipEmptyLine: false});

export const wrapToCheckbox = wrapPerLine({beforeText: '[ ] '});

export const insertHRule: StateCommand = ({state, dispatch}) => {
    const hrMarkup = '---';
    const tr = replaceOrInsertAfter(state, hrMarkup);
    dispatch(state.update(tr));
    return true;
};
