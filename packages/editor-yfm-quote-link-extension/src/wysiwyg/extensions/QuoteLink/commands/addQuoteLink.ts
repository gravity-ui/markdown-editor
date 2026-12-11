import {get$Cursor} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/selection.js';
import type {ExtensionDeps} from '@gravity-ui/markdown-editor/core';
import type {Command} from '@gravity-ui/markdown-editor/pm/state.js';
import {findParentNodeOfTypeClosestToPos} from '@gravity-ui/markdown-editor/pm/utils.js';

import {quoteLinkType} from '../QuoteLinkSpecs/const';

import {addQuoteLinkPlaceholder} from './addQuoteLinkPlaceholder';
import {allowsQuoteLinkAtCursor} from './allowsQuoteLinkAtCursor';

export const addQuoteLink =
    (deps: ExtensionDeps): Command =>
    (state, dispatch, view) => {
        const {selection, doc, schema} = state;
        const $cursor = get$Cursor(selection);
        if ($cursor && !allowsQuoteLinkAtCursor($cursor)) return false;

        const type = quoteLinkType(schema);
        const parent = findParentNodeOfTypeClosestToPos(selection.$from, type);
        const first = doc.firstChild;
        const hasTarget = parent
            ? selection.to <= selection.$from.end(parent.depth)
            : selection.from === 0 && first?.type === type && selection.to === first.nodeSize;
        return hasTarget && addQuoteLinkPlaceholder(deps)(state, dispatch, view);
    };
