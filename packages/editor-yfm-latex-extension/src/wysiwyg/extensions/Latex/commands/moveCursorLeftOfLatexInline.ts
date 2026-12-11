import {get$Cursor} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/selection.js';
import {type Command, TextSelection} from '@gravity-ui/markdown-editor/pm/state.js';

import {LatexNodeType} from '../LatexSpecs/const';

/**
 * Handle cursor movement to the left at the boundary of a LatexInline block
 */
export const moveCursorLeftOfLatexInline: Command = ({tr, schema}, dispatch) => {
    const $cursor = get$Cursor(tr.selection);

    if ($cursor) {
        const latexType = LatexNodeType.Inline(schema);
        const isOnAfterOfLatexInline = $cursor.nodeBefore?.type === latexType;
        const isOnStartOfLatexInline =
            $cursor.parentOffset === 0 && $cursor.parent.type === latexType;

        if (isOnAfterOfLatexInline || isOnStartOfLatexInline) {
            const newPos = $cursor.pos - 1;
            dispatch?.(tr.setSelection(TextSelection.create(tr.doc, newPos)));
            return true;
        }
    }

    return false;
};
