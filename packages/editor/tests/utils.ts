import type {Command, EditorState, Transaction} from 'prosemirror-state';

import type {Extension} from '../src/core';
import {DirectiveSyntaxContext, type DirectiveSyntaxOption} from '../src/utils/directive';

export function applyCommand(state: EditorState, command: Command) {
    let tr!: Transaction;
    const dispatch = (newTr: Transaction) => {
        tr = newTr;
    };
    const res = command(state, dispatch);
    return {res, tr};
}

export class DirectiveContext extends DirectiveSyntaxContext {
    setOption(option: DirectiveSyntaxOption | undefined) {
        this.option = option;
    }
}

export const sourceLines: Extension = (builder) =>
    builder.configureMd((md) => {
        md.core.ruler.push('source-lines', (state) => {
            for (const token of state.tokens) {
                if (token.map) token.attrSet('data-line', String(token.map[0]));
            }
        });
        return md;
    });
