import type {Node} from 'prosemirror-model';
import type {Command, EditorState} from 'prosemirror-state';
import {ReplaceStep} from 'prosemirror-transform';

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

        const type = pType(state.schema);
        const index = $from.index();
        const paragraph =
            type && !type.hasRequiredAttrs() && $from.parent.canReplaceWith(index, index, type)
                ? type.createAndFill(null, image)
                : null;
        const tr = state.tr.insert($from.pos, paragraph ?? image);
        const [step] = tr.steps;
        if (
            !(step instanceof ReplaceStep) ||
            step.from !== $from.pos ||
            step.to !== $from.pos ||
            step.slice.openStart ||
            step.slice.openEnd
        )
            return false;
        dispatch?.(tr);
        return true;
    };

export const canInsertImage = (state: EditorState) =>
    insertImage(imageType(state.schema).create({[ImageAttr.Src]: ''}))(state);
