import {type Command, type EditorState, TextSelection} from '@gravity-ui/markdown-editor/pm/state';
import {pType} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {
    allowsBlockAtCursor,
    get$Cursor,
    removeNode,
} from '@gravity-ui/markdown-editor/wysiwyg/utils';
import {
    bannerActionsTokenName,
    bannerContentTokenName,
    bannerImageTokenName,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

import {buttonNodeType} from '../../Button/ButtonSpecs';
import {bannerNodeType} from '../BannerSpecs';
import {bannerButtonStyles} from '../const';

export function bannerAt(state: EditorState, pos: number) {
    const node = state.doc.nodeAt(pos);
    return node?.type === bannerNodeType(state.schema) ? node : null;
}

export const insertBanner: Command = (state, dispatch) => {
    const $cursor = get$Cursor(state.selection);
    const type = bannerNodeType(state.schema);
    if ($cursor?.parent.type !== pType(state.schema) || !allowsBlockAtCursor(state.selection, type))
        return false;
    for (let depth = $cursor.depth - 1; depth > 0; depth--) {
        if ($cursor.node(depth).type === type) return false;
    }
    if (dispatch) {
        const {schema} = state;
        // The button node exists only with the `Button` extension.
        const button = buttonNodeType(schema)?.create(bannerButtonStyles[0]);
        const banner = type.create(null, [
            schema.nodes[bannerTitleTokenName].create(),
            schema.nodes[bannerContentTokenName].create(null, pType(schema).create()),
            ...(button ? [schema.nodes[bannerActionsTokenName].create(null, button)] : []),
            schema.nodes[bannerImageTokenName].create(),
        ]);
        const tr = state.tr.replaceSelectionWith(banner);
        let start = 0;
        tr.mapping.maps[tr.mapping.maps.length - 1].forEach((_from, _to, newFrom) => {
            start = newFrom;
        });
        // A split paragraph puts the replaced range inside its first half.
        const $start = tr.doc.resolve(start);
        const bannerPos = $start.nodeAfter?.type === type ? start : $start.after();
        // `+ 2` skips the opening tokens of the banner and of its title.
        dispatch(tr.setSelection(TextSelection.create(tr.doc, bannerPos + 2)).scrollIntoView());
    }
    return true;
};

export const removeBanner =
    (pos: number): Command =>
    (state, dispatch) => {
        const node = bannerAt(state, pos);
        if (!node) return false;
        if (dispatch) removeNode({node, pos, tr: state.tr, dispatch});
        return true;
    };
