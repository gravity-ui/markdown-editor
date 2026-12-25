import {type Fragment, type Node, Slice} from 'prosemirror-model';
import {AllSelection, TextSelection, type Transaction} from 'prosemirror-state';
import type {EditorView} from 'prosemirror-view';

import type {ContentHandler, MarkupString} from 'src/common';

import type {Parser} from './types/parser';

export class WysiwygContentHandler implements ContentHandler {
    // Keep unescaped input only while it belongs to the exact parsed document.
    readonly #sources = new WeakMap<Node, string>();
    #view: EditorView;
    #parser: Parser;

    constructor(view: EditorView, parser: Parser, initial?: {doc: Node; markup: string}) {
        this.#view = view;
        this.#parser = parser;
        if (initial) this.#sources.set(initial.doc, initial.markup);
    }

    get source() {
        return this.#sources.get(this.#view.state.doc);
    }

    clear(): void {
        this.#view.dispatch(
            this.#view.state.tr
                .setSelection(new AllSelection(this.#view.state.doc))
                .replaceSelection(Slice.empty),
        );
    }

    replace(newMarkup: MarkupString): void {
        const tr = this.#view.state.tr
            .setSelection(new AllSelection(this.#view.state.doc))
            .replaceSelection(new Slice(this.#parser.parse(newMarkup).content, 0, 0));
        this.#sources.set(tr.doc, newMarkup);
        this.#view.dispatch(tr);
    }

    prepend(markup: MarkupString): void {
        this.#view.dispatch(this.#view.state.tr.insert(0, this.#parser.parse(markup).content));
    }

    append(markup: MarkupString): void {
        let tr = this.#view.state.tr;

        if (tr.doc.lastChild?.type.name === 'paragraph' && tr.doc.lastChild.childCount === 0) {
            const pos = tr.doc.nodeSize - 3;
            tr = tr.replaceWith(pos - 1, pos + 1, this.#parser.parse(markup));
        } else {
            tr = this.appendContentTr(tr, markup);
        }

        if (tr.doc.lastChild?.type.name !== 'paragraph' || tr.doc.lastChild.childCount !== 0) {
            tr = this.appendContentTr(tr, '');
        }

        this.#view.dispatch(tr);
    }

    insert(markup: MarkupString): void {
        const {state} = this.#view;

        const $from = state.selection.$from;
        if ($from.parent.type.spec.code) {
            const {tr} = state;
            tr.replaceSelectionWith(state.schema.text(markup), true);
            this.#view.dispatch(tr.scrollIntoView());
            return;
        }

        const content = this.#parser.parse(markup).content;

        if (content.size === 0) return;

        const slice = getSliceFromMarkupFragment(content);
        this.#view.dispatch(state.tr.replaceSelection(slice).scrollIntoView());
    }

    moveCursor(position: 'start' | 'end'): void {
        switch (position) {
            case 'start': {
                const {tr} = this.#view.state;

                this.#view.dispatch(tr.setSelection(TextSelection.create(tr.doc, 1)));

                break;
            }
            case 'end': {
                const {lastChild} = this.#view.state.doc;

                const {tr} = this.#view.state;
                const pos = tr.doc.nodeSize - 2;

                if (!lastChild?.isTextblock && !lastChild?.isText) {
                    this.appendContentTr(tr, '');
                }

                this.#view.dispatch(
                    tr
                        .setSelection(TextSelection.create(tr.doc, tr.mapping.map(pos) - 1))
                        .scrollIntoView(),
                );

                break;
            }
            default:
                throw new Error('The "position" argument must be "start" or "end"');
        }
    }

    private appendContentTr(tr: Transaction, markup: MarkupString) {
        return tr.insert(tr.doc.nodeSize - 2, this.#parser.parse(markup).content);
    }
}

function getSliceFromMarkupFragment(fragment: Fragment): Slice {
    let start = 0;
    let end = 0;
    if (fragment.firstChild?.isTextblock) {
        start = 1;
        if (fragment.childCount === 1) {
            end = 1;
        }
    }
    return new Slice(fragment, start, end);
}
