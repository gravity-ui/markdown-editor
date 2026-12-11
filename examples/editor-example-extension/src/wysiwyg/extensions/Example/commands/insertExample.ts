import {get$Cursor} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/selection.js';
import {type Command, TextSelection} from '@gravity-ui/markdown-editor/pm/state.js';

import {i18n} from '../../../../i18n/example/i18n';
import {exampleNodeName} from '../ExampleSpecs/const';

export const insertExample: Command = (state, dispatch) => {
    const cursor = get$Cursor(state.selection);
    if (!cursor || cursor.depth === 0) return false;
    const type = state.schema.nodes[exampleNodeName];
    const insertion = state.doc.resolve(cursor.after());
    const index = insertion.index();
    if (!insertion.parent.canReplaceWith(index, index, type)) return false;
    if (dispatch) {
        const {pos} = insertion;
        const body = state.schema.text(i18n('body'));
        const tr = state.tr.insert(
            pos,
            type.create(null, state.schema.nodes.paragraph.create(null, body)),
        );
        dispatch(
            tr
                .setSelection(TextSelection.create(tr.doc, pos + 2, pos + 2 + body.nodeSize))
                .scrollIntoView(),
        );
    }
    return true;
};
