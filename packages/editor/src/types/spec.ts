////////////////////////////////////////////////////
///                                              ///
///   This is a place to extend spec types       ///
///                                              ///
////////////////////////////////////////////////////

export {};

declare module 'prosemirror-model' {
    interface NodeSpec {
        /**
         * Determines whether this node is part of complex block,
         * e.g. yfm-cut, yfm-note, tables, etc...
         * And indicates its own role
         */
        complex?: 'root' | 'inner' | 'leaf';
        escapeText?: boolean;

        /**
         * Set `false` to disable gapcursor selection inside this node.
         * @default true
         */
        gapcursor?: boolean;

        /**
         * Keys of the bound actions that can stay enabled while `selection.$from` is inside
         * this node; `isEnable` of every other action returns `false`.
         * The closest node with this list applies. `run`, keymaps, input rules and paste ignore it.
         */
        allowedActions?: readonly string[];
    }

    interface MarkSpec {
        /**
         * Can be used to indicate that this mark contains code.
         */
        code?: boolean;
    }
}
