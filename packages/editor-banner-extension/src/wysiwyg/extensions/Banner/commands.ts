import {get$Cursor, pType, removeNode} from '@gravity-ui/markdown-editor';
import {closeHistory} from '@gravity-ui/markdown-editor/pm/history.js';
import type {Node, Schema} from '@gravity-ui/markdown-editor/pm/model.js';
import {
    type Command,
    type EditorState,
    TextSelection,
} from '@gravity-ui/markdown-editor/pm/state.js';
import {
    type BannerBackground,
    type BannerDimensions,
    bannerBackground,
    bannerContentTokenName,
    bannerImageTokenName,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

import {i18n} from '../../../i18n';
import {dropNodeUploads, hasNodeUploads} from '../../plugins/NodeUploadPlugin';
import {changedAttrs} from '../../utils/attrs';
import {buttonNodeType} from '../Button/ButtonSpecs';

import {bannerNodeType} from './BannerSpecs';
import {newBannerButton} from './const';

function bannerAt(state: EditorState, pos: number) {
    const node = state.doc.nodeAt(pos);
    return node?.type === bannerNodeType(state.schema) ? node : null;
}

function newBanner(schema: Schema): Node {
    const paragraph = pType(schema);
    const button = buttonNodeType(schema)?.create(newBannerButton);
    return bannerNodeType(schema).create(null, [
        schema.nodes[bannerTitleTokenName].create(null, schema.text(i18n('title-placeholder'))),
        schema.nodes[bannerContentTokenName].create(
            null,
            paragraph.create(null, schema.text(i18n('content-placeholder'))),
        ),
        ...(button ? [paragraph.create(null, button)] : []),
    ]);
}

export const insertBanner: Command = (state, dispatch) => {
    const $cursor = get$Cursor(state.selection);
    if ($cursor?.parent.type !== pType(state.schema)) return false;
    const type = bannerNodeType(state.schema);
    for (let depth = $cursor.depth - 1; depth > 0; depth--) {
        if ($cursor.node(depth).type === type) return false;
    }
    if (dispatch) {
        const tr = state.tr.replaceSelectionWith(newBanner(state.schema));
        let start = 0;
        tr.mapping.maps[tr.mapping.maps.length - 1].forEach((_from, _to, newFrom) => {
            start = newFrom;
        });
        // A split paragraph puts the replaced range inside its first half.
        const $start = tr.doc.resolve(start);
        const bannerPos = $start.nodeAfter?.type === type ? start : $start.after();
        // The title text follows the opening tokens of the banner and of the title.
        const $title = tr.doc.resolve(bannerPos + 2);
        dispatch(
            tr
                .setSelection(TextSelection.create(tr.doc, $title.pos, $title.end()))
                .scrollIntoView(),
        );
    }
    return true;
};

export const setBannerDimension =
    <K extends keyof BannerDimensions>(pos: number, name: K, value: BannerDimensions[K]): Command =>
    (state, dispatch) => {
        const node = bannerAt(state, pos);
        if (!node) return false;
        if (dispatch && node.attrs[name] !== value) {
            dispatch(state.tr.setNodeAttribute(pos, name, value));
        }
        return true;
    };

/** Attributes that set the source of the background; a change of either drops a pending upload. */
export const bannerBackgroundSources = ['bg-image', 'bg-color'] as const;

export const setBannerBackground =
    (pos: number, background: Partial<BannerBackground>): Command =>
    (state, dispatch) => {
        const node = bannerAt(state, pos);
        if (!node) return false;
        if (dispatch) {
            const next = bannerBackground({...bannerBackground(node.attrs), ...background});
            const tr = state.tr;
            for (const [name, value] of changedAttrs(node.attrs, next)) {
                tr.setNodeAttribute(pos, name, value);
            }
            const changesSource = bannerBackgroundSources.some((name) => name in background);
            const cancelsUpload = changesSource && hasNodeUploads(state, pos);
            if (cancelsUpload) dropNodeUploads(tr, pos);
            if (tr.docChanged) {
                dispatch(closeHistory(tr));
            } else if (cancelsUpload) {
                dispatch(tr);
            }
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

export const bannerImageSources = ['src'] as const;

export const setBannerImage =
    (pos: number, src: string | null): Command =>
    (state, dispatch) => {
        const node = state.doc.nodeAt(pos);
        if (node?.type.name !== bannerImageTokenName) return false;
        if (dispatch && node.attrs.src !== src) {
            dispatch(closeHistory(state.tr.setNodeAttribute(pos, 'src', src)));
        }
        return true;
    };
