import {closeCompletion} from '@codemirror/autocomplete';
import {EditorState, Facet, Prec} from '@codemirror/state';
import type {EditorView} from '@codemirror/view';
import isEqual from 'es-toolkit/compat/isEqual';

import {getPhrases} from 'src/i18n/codemirror';

const dictionary = Facet.define<Record<string, string>>();

export function codeMirrorPhrases() {
    const phrases = getPhrases();
    return [dictionary.of(phrases), Prec.lowest(EditorState.phrases.of(phrases))];
}

export function setCodeMirrorPhrases(view: EditorView, phrases: Record<string, string>) {
    const [current] = view.state.facet(dictionary);
    if (!current || isEqual(current, phrases)) return;

    // Replacing the phrases facet recreates all view plugins and discards open dialogs.
    closeCompletion(view);
    Object.assign(current, phrases);
}
