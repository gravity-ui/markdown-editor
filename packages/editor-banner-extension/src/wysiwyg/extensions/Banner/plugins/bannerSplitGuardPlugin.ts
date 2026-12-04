import {NodeSelection, Plugin} from '@gravity-ui/markdown-editor/pm/state.js';

import {bannerNodeName} from '../BannerSpecs';

// Typing, Enter or paste over a selected banner part can put a block where the banner
// schema rejects it; ProseMirror then splits the banner to fit the block.
export const bannerSplitGuardPlugin = () =>
    new Plugin({
        filterTransaction: (tr, {selection}) => {
            const {$from} = selection;
            if (
                !(selection instanceof NodeSelection) ||
                $from.parent.type.name !== bannerNodeName
            ) {
                return true;
            }
            const $start = tr.doc.resolve(tr.mapping.map($from.start(), -1));
            const $end = tr.doc.resolve(tr.mapping.map($from.end()));
            return $start.sameParent($end);
        },
    });
