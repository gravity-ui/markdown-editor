import {Compartment, EditorState, Facet, Prec} from '@codemirror/state';
import type {EditorView} from '@codemirror/view';
import isEqual from 'es-toolkit/compat/isEqual';

import {getPhrases} from 'src/i18n/codemirror';

const dictionary = Facet.define<Record<string, string>, Record<string, string>>({
    combine: ([phrases]) => phrases,
    enables: (facet) =>
        Prec.lowest(EditorState.phrases.compute([facet], (state) => state.facet(facet))),
});
const language = new Compartment();

export function codeMirrorPhrases() {
    return language.of(dictionary.of(getPhrases()));
}

export function setCodeMirrorPhrases(view: EditorView, phrases: Record<string, string>) {
    // CodeMirror recreates its view plugins when the phrases facet changes.
    if (!isEqual(view.state.facet(dictionary), phrases)) {
        view.dispatch({effects: language.reconfigure(dictionary.of(phrases))});
    }
}
