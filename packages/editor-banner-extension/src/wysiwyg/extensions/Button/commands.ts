import {closeHistory} from '@gravity-ui/markdown-editor/pm/history.js';
import {type Command, NodeSelection, TextSelection} from '@gravity-ui/markdown-editor/pm/state.js';
import type {ButtonModel} from '@gravity-ui/markdown-plugin-banner';

import {changedAttrs} from '../../utils/attrs';

import {buttonNodeType} from './ButtonSpecs';

export const setButtonAttrs =
    (pos: number, attrs: Partial<ButtonModel & {label: string}>): Command =>
    (state, dispatch) => {
        const node = state.doc.nodeAt(pos);
        if (node?.type !== buttonNodeType(state.schema)) return false;
        if (dispatch) {
            const tr = state.tr;
            // An attribute step keeps the selection of the node, which keeps the settings window open.
            for (const [name, value] of changedAttrs(node.attrs, attrs)) {
                tr.setNodeAttribute(pos, name, value);
            }
            if (tr.docChanged) dispatch(closeHistory(tr));
        }
        return true;
    };

/** The first press selects the button next to the cursor; the editor removes a selected node. */
const selectButtonNear =
    (dir: -1 | 1): Command =>
    (state, dispatch) => {
        const $cursor = state.selection instanceof TextSelection ? state.selection.$cursor : null;
        const node = dir < 0 ? $cursor?.nodeBefore : $cursor?.nodeAfter;
        if (!$cursor || node?.type !== buttonNodeType(state.schema)) return false;
        if (dispatch) {
            const pos = dir < 0 ? $cursor.pos - node.nodeSize : $cursor.pos;
            dispatch(state.tr.setSelection(NodeSelection.create(state.doc, pos)).scrollIntoView());
        }
        return true;
    };

export const selectButtonBefore = selectButtonNear(-1);
export const selectButtonAfter = selectButtonNear(1);

/**
 * Removes the text between the cursor and a button up to a space, and leaves the button: the
 * browser reads the label of a button as a part of the word next to it and removes both.
 */
const deleteWordNear =
    (dir: -1 | 1): Command =>
    (state, dispatch) => {
        const {doc, selection} = state;
        const $cursor = selection instanceof TextSelection ? selection.$cursor : null;
        if (!$cursor) return false;
        const nodeAt = (pos: number) => {
            const $pos = doc.resolve(pos);
            return dir < 0 ? $pos.nodeBefore : $pos.nodeAfter;
        };
        let edge = $cursor.pos;
        for (let node = nodeAt(edge); node?.isText; node = nodeAt(edge)) {
            edge += dir * node.nodeSize;
        }
        if (edge === $cursor.pos || nodeAt(edge)?.type !== buttonNodeType(state.schema)) {
            return false;
        }
        if (dispatch) {
            const [from, to] = dir < 0 ? [edge, $cursor.pos] : [$cursor.pos, edge];
            const word = dir < 0 ? /\S*\s*$/ : /^\s*\S*/;
            const kept = doc.textBetween(from, to).replace(word, '').length;
            const tr =
                dir < 0 ? state.tr.delete(from + kept, to) : state.tr.delete(from, to - kept);
            dispatch(tr.scrollIntoView());
        }
        return true;
    };

export const deleteWordBefore = deleteWordNear(-1);
export const deleteWordAfter = deleteWordNear(1);
