import {closeHistory} from '@gravity-ui/markdown-editor/pm/history.js';
import {type Command, NodeSelection, TextSelection} from '@gravity-ui/markdown-editor/pm/state.js';
import type {ButtonModel} from '@gravity-ui/markdown-plugin-banner';

import {changedAttrs} from '../../utils/attrs';

import {buttonNodeType, isButtonRow} from './ButtonSpecs';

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
 * Backspace and Delete with a modifier remove one character in a row of buttons, as without it:
 * the browser deletes a word or a line next to a button unreliably.
 */
const deleteCharInButtonRow =
    (dir: -1 | 1): Command =>
    (state, dispatch) => {
        const $cursor = state.selection instanceof TextSelection ? state.selection.$cursor : null;
        if (!$cursor || !isButtonRow($cursor.parent)) return false;
        if (!(dir < 0 ? $cursor.nodeBefore : $cursor.nodeAfter)?.isText) return false;
        if (dispatch) {
            const from = dir < 0 ? $cursor.pos - 1 : $cursor.pos;
            dispatch(state.tr.delete(from, from + 1).scrollIntoView());
        }
        return true;
    };

export const deleteCharBeforeInButtonRow = deleteCharInButtonRow(-1);
export const deleteCharAfterInButtonRow = deleteCharInButtonRow(1);
