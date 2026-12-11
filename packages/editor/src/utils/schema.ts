import {setBlockType} from 'prosemirror-commands';
import {
    type Attrs,
    type ContentMatch,
    Fragment,
    Node,
    type NodeType,
    type Schema,
} from 'prosemirror-model';
import type {Command, Selection} from 'prosemirror-state';

import {get$Cursor} from './selection';

export const nodeTypeFactory = (nodeName: string) => (schema: Schema) => schema.nodes[nodeName];
export const markTypeFactory = (markName: string) => (schema: Schema) => schema.marks[markName];

export function isSameNodeType(a: Node | NodeType, b: Node | NodeType): boolean {
    const aType: NodeType = a instanceof Node ? a.type : a;
    const bType: NodeType = b instanceof Node ? b.type : b;
    return aType === bType;
}

/**
 * The textblock of the selection accepts `node` in place of the selection.
 * @internal
 */
export function canReplaceInlineInTextblock(selection: Selection, node: Node): boolean {
    const {$from, $to} = selection;
    if (!$from.sameParent($to) || !$from.parent.inlineContent) return false;

    const {parent} = $from;
    const content = parent.content
        .cut(0, $from.parentOffset)
        .append(Fragment.from(node))
        .append(parent.content.cut($to.parentOffset));
    return parent.type.validContent(content);
}

/**
 * An empty selection between blocks, or in a textblock that accepts `node` at the cursor.
 * @internal
 */
export const canStartInlineInsert = (selection: Selection, node: Node) =>
    selection.empty &&
    (!selection.$from.parent.inlineContent || canReplaceInlineInTextblock(selection, node));

/**
 * `false`: the schema of an isolating node around the text cursor excludes `block`.
 * `true`: the command decides; always `true` without a text cursor.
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

/** @internal */
export function setAllowedBlockType(type: NodeType, attrs?: Attrs | null): Command {
    const command = setBlockType(type, attrs);
    return (state, dispatch, view) =>
        allowsBlockAtCursor(state.selection, type) && command(state, dispatch, view);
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
