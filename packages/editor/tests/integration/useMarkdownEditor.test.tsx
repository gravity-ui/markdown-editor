import {TextSelection} from 'prosemirror-state';
import {type Root, createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {afterEach, assert, beforeEach, describe, expect, it, vi} from 'vitest';

import type {MarkdownEditorInstance, MarkdownEditorOptions} from 'src/bundle/types';
import {useMarkdownEditor} from 'src/bundle/useMarkdownEditor';
import {TableCellSelection, getTableGeometry} from 'src/wysiwyg/utils/table/cell-selection';

describe('Table cell selection configuration', () => {
    let root: Root;
    let editor: MarkdownEditorInstance;

    beforeEach(() => {
        vi.useFakeTimers();
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        root = createRoot(document.createElement('div'));
    });

    afterEach(() => {
        act(() => root.unmount());
        vi.clearAllTimers();
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    describe.each([
        ['Markdown', '| one | two |\n| --- | --- |\n| a | b |'],
        ['YFM', '#|\n|| one | two ||\n|#'],
    ])('%s table navigation', (_kind, markup) => {
        it.each([undefined, false, true])(
            'should enable cell navigation only with wysiwygConfig.tableCellSelection=true (value: %s)',
            (tableCellSelection) => {
                render({
                    initial: {markup},
                    wysiwygConfig: tableCellSelection === undefined ? {} : {tableCellSelection},
                });
                editor.getValue();
                const view = editor._wysiwygView;
                assert(view);
                const doc = view.state.doc;
                const geometry = getTableGeometry(doc.child(0));
                assert(geometry);
                const cell = geometry.cellAt(0, 0);
                assert(cell);
                view.dispatch(
                    view.state.tr.setSelection(TextSelection.near(doc.resolve(cell.offset + 1))),
                );

                expect(
                    view.someProp('handleKeyDown', (handler) =>
                        handler(view, new KeyboardEvent('keydown', {key: 'Tab'})),
                    ),
                ).toBe(true);
                expect(view.state.selection).toBeInstanceOf(
                    tableCellSelection ? TableCellSelection : TextSelection,
                );
                expect(doc.textBetween(view.state.selection.from, view.state.selection.to)).toBe(
                    'two',
                );
                expect(view.state.doc.eq(doc)).toBe(true);
            },
        );
    });

    function render(options: MarkdownEditorOptions) {
        act(() => root.render(<Harness options={options} />));
    }

    function Harness({options}: {options: MarkdownEditorOptions}) {
        editor = useMarkdownEditor(options);
        return null;
    }
});
