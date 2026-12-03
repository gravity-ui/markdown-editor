import {Schema} from 'prosemirror-model';
import {EditorState, TextSelection} from 'prosemirror-state';
import {builders, schema} from 'prosemirror-test-builder';
import {EditorView} from 'prosemirror-view';
import {describe, expect, it, vi} from 'vitest';

import {bindActions} from './actions';

describe('bindActions', () => {
    it('should bind actions', () => {
        const view = new EditorView(null, {
            state: EditorState.create({schema}),
        });

        const action1 = 'action1';
        const action2 = 'action2';

        const isActive1 = vi.fn((_a1) => false);
        const isEnable1 = vi.fn((_a1) => true);
        const run1 = vi.fn((_a1, _a2, _a3, _a4) => {});

        const actions = bindActions<string>({
            [action1]: {
                isActive: isActive1,
                isEnable: isEnable1,
                run: run1,
            },
            [action2]: {
                isActive: vi.fn((_a1) => true),
                isEnable: vi.fn((_a1) => false),
                run: vi.fn((_a1, _a2, _a3, _a4) => {}),
            },
        })(view);

        expect(action1 in actions).toBe(true);
        expect(action2 in actions).toBe(true);

        expect(actions[action1].isActive()).toBe(false);
        expect(actions[action1].isEnable()).toBe(true);

        expect(run1.mock.calls.length).toBe(0);
        expect(isActive1.mock.calls.length).toBe(1);
        expect(isEnable1.mock.calls.length).toBe(1);
        expect(isActive1.mock.calls[0][0] instanceof EditorState).toBe(true);
        expect(isEnable1.mock.calls[0][0] instanceof EditorState).toBe(true);

        actions.action1.run(
            // @ts-expect-error
            'test',
        );
        expect(run1.mock.calls.length).toBe(1);
        expect(run1.mock.calls[0][0] instanceof EditorState).toBe(true);
        expect(typeof run1.mock.calls[0][1] === 'function').toBe(true);
        expect(run1.mock.calls[0][2] instanceof EditorView).toBe(true);
        expect(run1.mock.calls[0][3]).toBe('test');
    });

    const container = {group: 'block', content: 'block+', toDOM: () => ['div', 0] as const};
    const restrictedSchema = new Schema({
        nodes: {
            doc: {content: 'block+'},
            paragraph: {group: 'block', content: 'text*', toDOM: () => ['p', 0]},
            outer: {...container, allowedActions: ['bold', 'strike']},
            inner: {...container, allowedActions: ['italic']},
            text: {},
        },
    });
    const {doc, paragraph, outer, inner} = builders(restrictedSchema);
    const restrictedDoc = doc(
        paragraph('<a>a'),
        outer(paragraph('<b>b<d>'), inner(paragraph('<c>c'))),
    );

    it.each([
        ['outside nodes with allowedActions', 'a', 'a', ['bold', 'italic']],
        ['inside a node with allowedActions', 'b', 'b', ['bold']],
        ['inside nested nodes with allowedActions', 'c', 'c', ['italic']],
        ['started outside a node with allowedActions', 'a', 'd', ['bold', 'italic']],
    ])('should enable only allowed actions when the selection is %s', (_, from, to, expected) => {
        const {tag} = restrictedDoc;
        const view = new EditorView(null, {
            state: EditorState.create({
                doc: restrictedDoc,
                selection: TextSelection.create(restrictedDoc, tag[from], tag[to]),
            }),
        });
        const actions = bindActions({
            bold: {isEnable: () => true, run: () => {}},
            italic: {isEnable: () => true, run: () => {}},
            strike: {isEnable: () => false, run: () => {}},
        })(view);

        const enabled = Object.entries(actions)
            .filter(([, action]) => action.isEnable())
            .map(([name]) => name);
        expect(enabled).toEqual(expected);
    });
});
