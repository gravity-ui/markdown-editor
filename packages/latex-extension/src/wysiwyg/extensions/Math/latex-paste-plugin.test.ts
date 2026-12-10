// @vitest-environment jsdom
import {
    BaseSchemaSpecs,
    Clipboard,
    DataTransferType,
    type Extension,
    ReactRenderStorage,
    ReactRendererExtension,
    TableCellSelection,
    TableCellSelectionExtension,
    WysiwygEditor,
    YfmTable,
    getTableGeometry,
} from '@gravity-ui/markdown-editor';
import {AllSelection, Plugin, TextSelection} from '@gravity-ui/markdown-editor/pm/state';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {afterEach, describe, expect, it} from 'vitest';

import {MathSpecs} from './MathSpecs';
import {latexPastePlugin} from './latex-paste-plugin';

const editors: WysiwygEditor[] = [];

afterEach(() => {
    editors.splice(0).forEach((editor) => editor.destroy());
});

describe.each([false, true])('LaTeX paste with table cell selection enabled: %s', (enabled) => {
    it('should preserve the paragraph when replacing its text with a formula', () => {
        const view = createView(enabled);
        view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 1, 6)));

        pasteLatex(view, '$$x^2$$');

        expect(view.state.doc.toJSON()).toEqual({
            type: 'doc',
            content: [
                {type: 'paragraph', attrs: {'data-line': null}},
                {type: 'math_display', content: [{type: 'text', text: '$$x^2$$'}]},
                {
                    type: 'paragraph',
                    attrs: {'data-line': null},
                    content: [{type: 'text', text: 'after'}],
                },
            ],
        });
    });

    it('should keep the pasted formula selected when replacing the whole document', () => {
        const view = createView(enabled);
        view.dispatch(view.state.tr.setSelection(new AllSelection(view.state.doc)));

        pasteLatex(view, '$$x^2$$');

        expect(view.state.doc.toJSON()).toEqual({
            type: 'doc',
            content: [{type: 'math_display', content: [{type: 'text', text: '$$x^2$$'}]}],
        });
        expect(view.state.selection).toBeInstanceOf(AllSelection);
    });
});

it.each([
    {text: 'x^2', expected: 'x^2'},
    {text: '\n  \n', expected: ''},
])('should replace all selected cells with ordinary LaTeX: $text', ({text, expected}) => {
    const view = createView(true, {
        initialContent: '#|\n|| A | B ||\n|| C | D ||\n|#',
        extra: (builder) =>
            builder
                .use(ReactRendererExtension, new ReactRenderStorage())
                .use(YfmTable, {controls: false}),
    });
    const geometry = getTableGeometry(view.state.doc.firstChild!)!;
    const cells = geometry.cellsInRect({top: 0, left: 0, bottom: 2, right: 2});
    view.dispatch(
        view.state.tr.setSelection(
            TableCellSelection.create(view.state.doc, cells[0].offset, cells[3].offset),
        ),
    );

    pasteLatex(view, text);

    const table = getTableGeometry(view.state.doc.firstChild!)!;
    const result = table.cellsInRect({top: 0, left: 0, bottom: 2, right: 2});
    expect(result.map((cell) => cell.node.textContent)).toEqual(['', '', '', expected]);
    expect(result[3].node.firstChild!.type.name).toBe(expected ? 'math_display' : 'paragraph');
    view.state.doc.check();
});

function createView(
    enabled: boolean,
    {initialContent = 'hello\n\nafter', extra}: {initialContent?: string; extra?: Extension} = {},
) {
    let view: EditorView | undefined;
    const editor = new WysiwygEditor({
        initialContent,
        extensions: (builder) => {
            builder
                .use(BaseSchemaSpecs, {})
                .use(Clipboard, {})
                .use(MathSpecs)
                .addPlugin(latexPastePlugin, builder.Priority.VeryHigh)
                .addPlugin(
                    () =>
                        new Plugin({
                            view(editorView) {
                                view = editorView;
                                return {};
                            },
                        }),
                );
            if (enabled) builder.use(TableCellSelectionExtension);
            extra?.(builder);
        },
    });
    editors.push(editor);
    return view!;
}

function pasteLatex(view: EditorView, text: string) {
    const data: Record<string, string> = {
        [DataTransferType.Text]: text,
        [DataTransferType.VSCodeData]: JSON.stringify({mode: 'latex'}),
    };
    const event = new Event('paste', {bubbles: true, cancelable: true});
    Object.defineProperty(event, 'clipboardData', {
        value: {types: Object.keys(data), getData: (type: string) => data[type] ?? ''},
    });
    view.dispatchEvent(event);
}
