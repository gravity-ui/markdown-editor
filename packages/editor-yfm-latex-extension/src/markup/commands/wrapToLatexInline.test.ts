import {
    EditorSelection,
    EditorState,
    type StateCommand,
} from '@gravity-ui/markdown-editor/cm/state';
import {toggleItalic} from '@gravity-ui/markdown-editor/markup/commands';
import {expect, it} from 'vitest';

import {wrapToLatexInline} from './wrapToLatexInline';

it.each([
    ['forward', 0, 13],
    ['backward', 13, 0],
] as const)(
    'should keep the %s selection around both wrapped paragraphs',
    (_name, anchor, head) => {
        const initial = EditorState.create({
            doc: 'First\n\nSecond',
            selection: EditorSelection.single(anchor, head),
        });
        const state = run(wrapToLatexInline, initial);
        const expected = '$First$\n\n$Second$';

        expect(state.doc.toString()).toBe(expected);
        expect(state.selection).toEqual(
            anchor < head
                ? EditorSelection.single(0, expected.length)
                : EditorSelection.single(expected.length, 0),
        );
        expect(run(toggleItalic, state).doc.toString()).toBe('_$First$_\n\n_$Second$_');
    },
);

it('should keep the cursor inside an empty inline formula', () => {
    const state = run(wrapToLatexInline, EditorState.create());

    expect(state.doc.toString()).toBe('$$');
    expect(state.selection.main).toEqual(EditorSelection.cursor(1));
});

function run(command: StateCommand, state: EditorState) {
    let result = state;
    command({
        state,
        dispatch: (transaction) => {
            result = transaction.state;
        },
    });
    return result;
}
