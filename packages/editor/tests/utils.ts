import type {Slice} from 'prosemirror-model';
import type {Command, EditorState, Transaction} from 'prosemirror-state';
import {expect, vi} from 'vitest';

import {DirectiveSyntaxContext, type DirectiveSyntaxOption} from '../src/common/utils/directive';
import {readMatrixSlice} from '../src/wysiwyg/utils/table/matrix/slice';

export function applyCommand(state: EditorState, command: Command) {
    let tr!: Transaction;
    const dispatch = (newTr: Transaction) => {
        tr = newTr;
    };
    const res = command(state, dispatch);
    return {res, tr};
}

export function expectRejectedCommand(state: EditorState, command: Command) {
    const dispatch = vi.fn();
    expect(command(state)).toBe(false);
    expect(command(state, dispatch)).toBe(false);
    expect(dispatch).not.toHaveBeenCalled();
}

export class DirectiveContext extends DirectiveSyntaxContext {
    setOption(option: DirectiveSyntaxOption | undefined) {
        this.option = option;
    }
}

export function readValidMatrixSlice(slice: Slice) {
    const result = readMatrixSlice(slice);
    if (!result || result === 'invalid') throw new Error('Expected a valid matrix slice');
    return result.source;
}
