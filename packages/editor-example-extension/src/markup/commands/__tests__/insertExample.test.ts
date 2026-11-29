import {EditorState} from '@gravity-ui/markdown-editor/cm/state';
import {expect, it} from 'vitest';

import {insertExample} from '../insertExample';

it('should insert an example after the current line', () => {
    let state = EditorState.create({doc: 'Notes'});
    expect(
        insertExample({
            state,
            dispatch: (tr) => {
                state = tr.state;
            },
        }),
    ).toBe(true);
    expect(state.doc.toString()).toBe('Notes\n\n::example Example text\n\n');
});
