import {get$Cursor} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/selection.js';
import {type Command, NodeSelection} from '@gravity-ui/markdown-editor/pm/state.js';

import {LatexNodeType} from '../LatexSpecs/const';

/**
 * If cursor at the beginning of LatexInline:
 * - if the formula is empty – remove anchor
 * - if the formula has content – select node with NodeSelection
 */
export const removeEmptyLatexInlineIfCursorIsAtBeginning: Command = ({tr, schema}, dispatch) => {
    const $cursor = get$Cursor(tr.selection);
    if ($cursor?.parent.type === LatexNodeType.Inline(schema) && $cursor.start() === $cursor.pos) {
        const isEmptyAnchor = $cursor.parent.nodeSize <= 2;
        if (isEmptyAnchor) {
            dispatch?.(tr.delete($cursor.before(), $cursor.after()));
        } else {
            dispatch?.(tr.setSelection(NodeSelection.create(tr.doc, $cursor.before())));
        }
        return true;
    }
    return false;
};
