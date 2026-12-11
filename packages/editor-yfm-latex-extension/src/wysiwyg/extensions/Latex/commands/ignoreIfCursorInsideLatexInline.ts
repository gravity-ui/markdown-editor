import {get$Cursor} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/selection.js';
import type {Command} from '@gravity-ui/markdown-editor/pm/state.js';

import {LatexNodeType} from '../LatexSpecs/const';

export const ignoreIfCursorInsideLatexInline: Command = ({selection, schema}) => {
    const $cursor = get$Cursor(selection);
    return $cursor?.parent.type === LatexNodeType.Inline(schema);
};
