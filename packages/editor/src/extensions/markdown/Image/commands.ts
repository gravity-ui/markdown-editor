import {Fragment, type Node} from 'prosemirror-model';
import type {Command, EditorState} from 'prosemirror-state';

import {canReplaceInlineInTextblock} from '../../../utils/schema';
import {pType} from '../../base/BaseSchema';

import {ImageAttr, imageType} from './ImageSpecs';

export const insertImage =
    (image: Node): Command =>
    (state, dispatch) => {
        const {selection} = state;
        const {$from} = selection;
        if (!selection.empty) return false;

        if ($from.parent.inlineContent) {
            if (!canReplaceInlineInTextblock(selection, image)) return false;
            dispatch?.(state.tr.insert($from.pos, image));
            return true;
        }

        const paragraph = pType(state.schema).createAndFill(null, image);
        const index = $from.index();
        if (!paragraph || !$from.parent.canReplace(index, index, Fragment.from(paragraph))) {
            return false;
        }
        dispatch?.(state.tr.insert($from.pos, paragraph));
        return true;
    };

export const canInsertImage = (state: EditorState) =>
    insertImage(imageType(state.schema).create({[ImageAttr.Src]: ''}))(state);
