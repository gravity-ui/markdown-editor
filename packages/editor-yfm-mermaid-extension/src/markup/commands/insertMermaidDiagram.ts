import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state';
import {replaceOrInsertAfter} from '@gravity-ui/markdown-editor/markup/utils';

export const insertMermaidDiagram: StateCommand = ({state, dispatch}) => {
    const markup = `\`\`\`mermaid
sequenceDiagram
    Alice->>Bob: Hi Bob
    Bob->>Alice: Hi Alice
\`\`\``;

    const tr = replaceOrInsertAfter(state, markup);
    dispatch(state.update(tr));
    return true;
};
