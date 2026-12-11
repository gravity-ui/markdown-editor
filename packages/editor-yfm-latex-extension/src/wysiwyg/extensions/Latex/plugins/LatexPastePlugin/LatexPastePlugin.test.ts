// @vitest-environment jsdom
import {ReactRenderStorage} from '@gravity-ui/markdown-editor/common/react-utils';
import {DataTransferType} from '@gravity-ui/markdown-editor/common/utils';
import {AllSelection, Plugin, TextSelection} from '@gravity-ui/markdown-editor/pm/state';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {type Extension, WysiwygEditor} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {
    Clipboard,
    ReactRendererExtension,
    Table,
    TableCellSelectionExtension,
    YfmTable,
} from '@gravity-ui/markdown-editor/wysiwyg/extensions';
import {BaseSchemaSpecs, CodeSpecs} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {TableCellSelection, getTableGeometry} from '@gravity-ui/markdown-editor/wysiwyg/utils';
import {assert, describe, expect, it, onTestFinished} from 'vitest';

import {LatexExtension} from '../../Latex';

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
    const view = createTableView('#|\n|| A | B ||\n|| C | D ||\n|#');

    pasteLatex(view, text);

    const result = tableCells(view);
    expect(result.map((cell) => cell.node.textContent)).toEqual(['', '', '', expected]);
    expect(result[3].node.child(0).type.name).toBe(expected ? 'math_display' : 'paragraph');
    view.state.doc.check();
});

it.each(['| `A` | B |\n| --- | --- |\n| C | `D` |', '#|\n|| `A` | B ||\n|| C | `D` ||\n|#'])(
    'should paste an HTML table before LaTeX into selected cells: %s',
    (initialContent) => {
        const view = createTableView(initialContent);

        pasteLatex(view, 'x^2', '<table><tr><td>X</td></tr></table>');

        expect(tableCells(view).map((cell) => cell.node.textContent)).toEqual(['X', 'B', 'C', 'D']);
    },
);

it('should prefer editor markup when a formula contains an HTML table', () => {
    const view = createView(true, {initialContent: '', extra: (builder) => builder.use(Table)});

    paste(view, {
        [DataTransferType.Html]:
            '<div class="g-md-latex-block"><table><tr><td>ONE</td></tr></table></div>',
        [DataTransferType.Yfm]: 'from markup',
        [DataTransferType.Text]: 'plain text',
    });

    expect(view.state.doc.textContent).toBe('from markup');
});

function createTableView(initialContent: string) {
    const view = createView(true, {
        initialContent,
        extra: (builder) => builder.use(Table).use(YfmTable, {controls: false}).use(CodeSpecs),
    });
    const cells = tableCells(view);
    view.dispatch(
        view.state.tr.setSelection(
            TableCellSelection.create(view.state.doc, cells[0].offset, cells[3].offset),
        ),
    );
    return view;
}

function tableCells(view: EditorView) {
    const table = getTableGeometry(view.state.doc.child(0));
    assert.isNotNull(table);
    return table.cellsInRect({top: 0, left: 0, bottom: table.height, right: table.width});
}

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
                .use(ReactRendererExtension, new ReactRenderStorage())
                .use(Clipboard, {})
                .use(LatexExtension, {loadRuntimeScript: () => {}})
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
    onTestFinished(() => editor.destroy());
    assert.isDefined(view);
    return view;
}

function pasteLatex(view: EditorView, text: string, html?: string) {
    paste(view, {
        ...(html && {[DataTransferType.Html]: html}),
        [DataTransferType.Text]: text,
        [DataTransferType.VSCodeData]: JSON.stringify({mode: 'latex'}),
    });
}

function paste(view: EditorView, data: Record<string, string>) {
    const event = new Event('paste', {bubbles: true, cancelable: true});
    Object.defineProperty(event, 'clipboardData', {
        value: {files: [], types: Object.keys(data), getData: (type: string) => data[type] ?? ''},
    });
    view.dispatchEvent(event);
}
