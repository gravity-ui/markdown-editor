import type {ResolvedPos} from '@gravity-ui/markdown-editor/pm/model.js';
import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';

import {bannerNodeName} from '../BannerSpecs';

const bannerDepth = ($pos: ResolvedPos) => {
    let depth = $pos.depth;
    while (depth > 0 && $pos.node(depth).type.name !== bannerNodeName) depth--;
    return depth;
};

const bannerPos = ($pos: ResolvedPos) => {
    const depth = bannerDepth($pos);
    return depth ? $pos.before(depth) : -1;
};

// Input that puts a block where the banner schema rejects it, such as typing over a selected
// part or a block input rule, makes ProseMirror split the banner to fit the block.
export const bannerSplitGuardPlugin = () =>
    new Plugin({
        filterTransaction: (tr, {selection: {$from}}) => {
            const depth = bannerDepth($from);
            // Undo and redo restore states that existed, such as two banners before a merge.
            if (!depth || tr.getMeta('history$')) return true;
            const first = bannerPos(tr.doc.resolve(tr.mapping.map($from.start(depth), -1)));
            const last = bannerPos(tr.doc.resolve(tr.mapping.map($from.end(depth))));
            return first < 0 || last < 0 || first === last;
        },
    });
