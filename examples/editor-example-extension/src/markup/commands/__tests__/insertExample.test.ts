import {EditorState} from '@gravity-ui/markdown-editor/cm/state';
import {expect, it} from 'vitest';

import {insertExample} from '../insertExample';

it.each([
    ['insert after the current line', 2, 2, 'Notes\n\n:::example\nExample text\n:::\n\n'],
    ['insert after a partial selection', 1, 3, 'Notes\n\n:::example\nExample text\n:::\n\n'],
    ['replace a full-line selection', 0, 5, ':::example\nExample text\n:::'],
] as const)('should %s', (_name, anchor, head, expected) => {
    let state = EditorState.create({doc: 'Notes', selection: {anchor, head}});
    expect(
        insertExample({
            state,
            dispatch: (tr) => {
                state = tr.state;
            },
        }),
    ).toBe(true);
    expect(state.doc.toString()).toBe(expected);
    expect(state.selection.main.empty).toBe(true);
    expect(state.selection.main.head).toBe(expected.trimEnd().length);
});
