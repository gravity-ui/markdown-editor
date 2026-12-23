import {newlineInCode} from 'prosemirror-commands';
import type {Command} from 'prosemirror-state';

import type {ExtensionDeps} from 'src/wysiwyg/core';
import {setAllowedBlockType} from 'src/wysiwyg/utils/schema';
import {isDefaultOrEmptySelection} from 'src/wysiwyg/utils/selection';

import {toParagraph} from '../../base/BaseSchema';

import {codeBlockType} from './const';

export {newlineInCode};

export const resetCodeblock: Command = (state, dispatch, view) => {
    const {selection} = state;
    if (
        selection.empty &&
        selection.$from.parent.type === codeBlockType(state.schema) &&
        view?.endOfTextblock('backward', state)
    ) {
        return toParagraph(state, dispatch, view);
    }
    return false;
};

export const setCodeBlockType =
    ({serializer}: ExtensionDeps): Command =>
    (state, dispatch) => {
        if (!isDefaultOrEmptySelection(state.selection)) return false;

        const nodeType = codeBlockType(state.schema);

        if (!setAllowedBlockType(nodeType)(state)) return false;

        if (dispatch) {
            // FIXME: Verify and use Node instead of Fragment
            const markup = serializer.serialize(state.selection.content().content as any, {
                escape: false,
            });
            dispatch(
                state.tr.replaceSelectionWith(
                    nodeType.createAndFill({}, markup ? state.schema.text(markup) : null)!,
                ),
            );
        }
        return true;
    };
