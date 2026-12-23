import {DOMParser, Fragment, type ParseOptions, type Slice} from 'prosemirror-model';
import {EditorState, Plugin, TextSelection} from 'prosemirror-state';
import {EditorView} from 'prosemirror-view';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {type ExtensionDeps, ExtensionsManager} from '#core';
import {ReactRenderStorage} from 'src/common/react-renderer';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {ReactRendererExtension} from 'src/wysiwyg/extensions/behavior/ReactRenderer';
import {Bold, boldMarkName} from 'src/wysiwyg/extensions/markdown/Bold';

import {ClipboardEventMock, DataTransferMock} from '../../../../../tests/event-mock';
import {readValidMatrixSlice} from '../../../../../tests/utils';

import {Table} from './index';

const views: EditorView[] = [];
beforeEach(() => vi.stubGlobal('ClipboardEvent', ClipboardEventMock));
afterEach(() => {
    views.splice(0).forEach((view) => view.destroy());
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('Markdown table HTML paste', () => {
    it('should retain one body row through the selected parser and transforms once', () => {
        let parses = 0;
        let transforms = 0;
        let inputColspan: number | undefined;
        class UserParser extends DOMParser {
            parseSlice(dom: Parameters<DOMParser['parseSlice']>[0], options: ParseOptions = {}) {
                parses++;
                inputColspan = (dom as HTMLElement).querySelector('td')?.colSpan;
                return super.parseSlice(dom, options);
            }
        }
        const {paste} = createView({
            extra: ({schema}) =>
                new Plugin({
                    props: {
                        clipboardParser: new UserParser(schema, DOMParser.fromSchema(schema).rules),
                        transformPastedHTML: (html) => html.replace('original', 'changed'),
                        transformPasted(slice) {
                            transforms++;
                            return slice;
                        },
                    },
                }),
        });

        const slice = paste('<table><tr><td colspan="2">original</td><td>B</td></tr></table>');

        expect(slice.content.firstChild!.type.name).toBe('tbody');
        expect(texts(slice)).toEqual(['changed', '', 'B']);
        expect(inputColspan).toBe(2);
        expect(parses).toBe(1);
        expect(transforms).toBe(1);
    });

    it('should let a custom clipboard parser handle the original table', () => {
        const {paste} = createView({
            extra: ({schema}) =>
                new Plugin({
                    props: {
                        clipboardParser: new DOMParser(schema, [
                            {
                                tag: 'table',
                                node: 'paragraph',
                                getContent: () => Fragment.from(schema.text('custom table')),
                            },
                        ]),
                    },
                }),
        });

        const slice = paste('<table><tr><td>A</td><td>B</td></tr></table>');

        expect(slice.content.firstChild?.type.name).toBe('paragraph');
        expect(slice.content.firstChild?.textContent).toBe('custom table');
    });

    it('should preserve header roles across row groups and keep only one Markdown header', () => {
        const {paste} = createView();
        const slice = paste(
            '<table><thead><tr><td>H</td></tr><tr><th>J</th></tr></thead><tbody><tr><td>A</td></tr></tbody><tbody><tr><td>B</td></tr></tbody><tfoot><tr><td>F</td></tr></tfoot></table>',
        );

        expect(texts(slice)).toEqual(['H', 'J', 'A', 'B', 'F']);
        expect(readValidMatrixSlice(slice)!.rows[0]).toBe(0);
    });

    it('should expand spans positionally and keep each owner text once', () => {
        const {paste} = createView();
        const slice = paste(
            '<table><tr><td rowspan="2">A</td><td colspan="2">B</td></tr><tr><td>C</td><td>D</td></tr></table>',
        );

        expect(texts(slice)).toEqual(['A', 'B', '', '', 'C', 'D']);
        expect(readValidMatrixSlice(slice)!.width).toBe(3);
    });

    it('should limit a zero rowspan to its own row group', () => {
        const {paste} = createView();
        const slice = paste(
            '<table><thead><tr><th rowspan="0">H</th><th>J</th></tr><tr><th>K</th></tr></thead><tbody><tr><td>A</td><td>B</td></tr></tbody></table>',
        );

        expect(texts(slice)).toEqual(['H', 'J', '', 'K', 'A', 'B']);
    });

    it('should preserve bold text from an HTML table wrapper', () => {
        const {paste} = createView();
        const slice = paste(
            '<div style="font-weight:bold"><table><tr><td>A</td></tr></table></div>',
        );

        const text = readValidMatrixSlice(slice).cells[0].node.firstChild;
        expect(text?.toJSON()).toMatchObject({text: 'A', marks: [{type: boldMarkName}]});
    });

    it('should flatten blocks and nested tables with spaces while retaining inline marks', () => {
        const {paste} = createView();
        const slice = paste(
            '<table><tr><td><p><strong>A</strong></p><ul><li>B</li><li>C</li></ul><table><tr><td>D</td></tr></table>TAIL</td></tr></table>',
        );
        const source = readValidMatrixSlice(slice)!;

        expect(texts(slice)).toEqual(['A B C D TAIL']);
        expect(source.cells[0].node.content.firstChild!.marks[0].type.name).toBe(boldMarkName);
    });

    it('should keep large spans bounded by falling back to real cells', () => {
        const {paste} = createView();
        const slice = paste(
            `<table><tr><td colspan="1000" rowspan="20">A</td></tr>${'<tr></tr>'.repeat(19)}</table>`,
        );
        const source = readValidMatrixSlice(slice)!;

        expect([source.width, source.height]).toEqual([1, 20]);
        expect(texts(slice).filter(Boolean)).toEqual(['A']);
    });

    it.each([
        ['mixed content', '<p>before</p><table><tr><td>A</td></tr></table>', true],
        ['PM slice metadata', '<table data-pm-slice="1 1 []"><tr><td>A</td></tr></table>', true],
        [
            'a PM slice wrapper',
            '<div data-pm-slice="1 1 []"><table><tr><td>A</td></tr></table></div>',
            true,
        ],
        [
            'a full PM table with an empty header',
            '<table data-pm-slice="0 0 []"><thead><tr><th></th></tr></thead><tbody><tr><td>A</td></tr></tbody></table>',
            true,
        ],
        ['a disabled feature', '<table><tr><td>A</td></tr></table>', false],
        [
            'PM metadata with an old paste marker',
            '<table data-md-table-paste data-pm-slice="0 0 -1 []"><tbody><tr><td>A</td></tr></tbody></table>',
            true,
        ],
    ])('should keep table HTML outside matrix normalization for %s', (_name, html, enabled) => {
        const {view} = createView({enabled});
        let result = html;
        view.someProp('transformPastedHTML', (transform) => {
            result = transform(result, view);
        });
        expect(result).toBe(html.replace(' data-md-table-paste', ''));
    });

    it.each(['', ' data-md-table-paste'])(
        'should keep external drop on the standard route without affecting the next paste with marker=%s',
        (marker) => {
            const {view, paste} = createView();
            const html = `<table${marker}><thead><tr><th>H</th></tr></thead><tbody><tr><td>A</td></tr></tbody></table>`;
            const data = new DataTransferMock();
            data.setData('text/html', html);
            const event = new Event('drop', {bubbles: true, cancelable: true});
            Object.defineProperty(event, 'dataTransfer', {value: data});
            vi.spyOn(view, 'posAtCoords').mockReturnValue({pos: 0, inside: -1, affinity: 0});

            view.dom.dispatchEvent(event);

            expect(view.state.doc.firstChild!.type.name).toBe('table');
            view.state.doc.check();
            view.dispatch(view.state.tr.setSelection(TextSelection.atEnd(view.state.doc)));
            expect(paste(html).content.firstChild!.type.name).toBe('tbody');
        },
    );
});

function createView({
    enabled = true,
    extra,
}: {
    enabled?: boolean;
    extra?: (deps: ExtensionDeps) => Plugin;
} = {}) {
    let received: Slice;
    const {schema, plugins} = new ExtensionsManager({
        extensions: (builder) => {
            builder.context.set('tableCellSelection', enabled);
            builder
                .use(BaseSchemaSpecs, {})
                .use(ReactRendererExtension, new ReactRenderStorage())
                .use(Bold, {})
                .use(Table);
            if (extra) builder.addPlugin(extra);
            builder.addPlugin(
                () =>
                    new Plugin({
                        props: {
                            handlePaste(_view, _event, slice) {
                                received = slice;
                                return true;
                            },
                        },
                    }),
            );
        },
    }).build();
    const view = new EditorView(null, {state: EditorState.create({schema, plugins})});
    views.push(view);
    return {
        view,
        paste(html: string) {
            view.pasteHTML(html);
            return received!;
        },
    };
}

function texts(slice: Slice): string[] {
    return readValidMatrixSlice(slice)!.cells.map((cell) => cell.node.textContent);
}
