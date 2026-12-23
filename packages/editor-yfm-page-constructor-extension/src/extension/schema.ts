import type {ContentMatch, NodeType} from '@gravity-ui/markdown-editor/pm/model';
import type {Selection} from '@gravity-ui/markdown-editor/pm/state';
import {get$Cursor} from '@gravity-ui/markdown-editor/wysiwyg/utils';

/**
 * Every isolating node around the cursor can contain `block` at some depth of its content.
 * A copy of `allowsBlockAtCursor` of the editor core, which keeps it internal.
 */
export function allowsBlockAtCursor(selection: Selection, block: NodeType): boolean {
    const $cursor = get$Cursor(selection);
    if (!$cursor) return true;

    for (let depth = $cursor.depth; depth > 0; depth--) {
        const scope = $cursor.node(depth).type;
        if (scope.spec.isolating && !canContain(scope.contentMatch, block)) return false;
    }
    return true;
}

function canContain(match: ContentMatch, block: NodeType, seen = new Set<ContentMatch>()): boolean {
    if (seen.has(match)) return false;
    seen.add(match);

    for (let i = 0; i < match.edgeCount; i++) {
        const {type, next} = match.edge(i);
        if (type === block) return true;
        if (canContain(type.contentMatch, block, seen)) return true;
        if (canContain(next, block, seen)) return true;
    }
    return false;
}
