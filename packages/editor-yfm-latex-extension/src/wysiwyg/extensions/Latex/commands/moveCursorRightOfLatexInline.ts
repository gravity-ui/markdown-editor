import {get$Cursor} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/selection.js';
import {type Command, TextSelection} from '@gravity-ui/markdown-editor/pm/state.js';

import {LatexNodeType} from '../LatexSpecs/const';

/**
 * Handle cursor movement to the right at the boundary of a LatexInline block
 */
export const moveCursorRightOfLatexInline: Command = ({tr, schema}, dispatch) => {
    const $cursor = get$Cursor(tr.selection);

    if ($cursor) {
        const latexType = LatexNodeType.Inline(schema);
        const isOnBeforeOfLatexInline = $cursor.nodeAfter?.type === latexType;
        const isOnEndOfLatexInline =
            $cursor.parentOffset === $cursor.parent.content.size &&
            $cursor.parent.type === latexType;

        if (isOnBeforeOfLatexInline || isOnEndOfLatexInline) {
            const newPos = $cursor.pos + 1;
            dispatch?.(tr.setSelection(TextSelection.create(tr.doc, newPos)));
            return true;
        }
    }

    return false;
};
