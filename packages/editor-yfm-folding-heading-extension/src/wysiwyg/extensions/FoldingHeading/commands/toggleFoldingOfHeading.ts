import type {Command} from '@gravity-ui/markdown-editor/pm/state';
import {pType} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';

import {FoldingHeadingAttr} from '../FoldingHeadingSpecs/const';
import {insideHeading, isFoldingHeading, parseLevel} from '../utils';

export const toggleFoldingOfHeading: Command = (state, dispatch) => {
    if (!insideHeading(state.selection)) return false;
    if (dispatch) {
        const {$head} = state.selection;
        const folding = isFoldingHeading($head.parent);
        const level = parseLevel($head.parent);

        const tr = state.tr.setNodeAttribute(
            $head.before(),
            FoldingHeadingAttr.Folding,
            folding ? null : false,
        );

        if (!folding) {
            // insert empty paragraph if content of new folding heading is empty
            const nextNode = $head.node(-1).maybeChild($head.indexAfter(-1));
            if (!nextNode || (isFoldingHeading(nextNode) && parseLevel(nextNode) <= level)) {
                tr.insert($head.after(), pType(state.schema).create());
            }
        }

        dispatch(tr);
    }
    return true;
};
