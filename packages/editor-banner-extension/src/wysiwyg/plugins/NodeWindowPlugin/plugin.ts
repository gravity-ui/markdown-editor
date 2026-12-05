import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {
    type EditorState,
    NodeSelection,
    Plugin,
    PluginKey,
    type Transaction,
} from '@gravity-ui/markdown-editor/pm/state.js';
import {Decoration, DecorationSet} from '@gravity-ui/markdown-editor/pm/view.js';

export type NodeWindow = {focus: boolean};

/**
 * The window of a selected node, such as its settings: a newly selected node shows it and keeps
 * the focus in the editor, Enter moves the focus into it, Escape closes it. The node view shows
 * the window by the decoration that `find` reads.
 */
export function nodeWindow(name: string, isTarget: (node: Node) => boolean) {
    const key = new PluginKey<DecorationSet>(name);
    const selected = ({selection}: EditorState) =>
        selection instanceof NodeSelection && isTarget(selection.node) ? selection : null;
    const isOpen = (state: EditorState) => Boolean(key.getState(state)?.find().length);
    /** `true` opens the window with the focus inside; `false` closes it. */
    const setOpen = (tr: Transaction, open: boolean) => tr.setMeta(key, open);
    const plugin = () =>
        new Plugin<DecorationSet>({
            key,
            state: {
                init: () => DecorationSet.empty,
                apply(tr, decorations, oldState, state) {
                    const selection = selected(state);
                    const open: boolean | undefined = tr.getMeta(key);
                    if (!selection || open === false) return DecorationSet.empty;
                    if (open || (tr.selectionSet && !oldState.selection.eq(selection))) {
                        const spec = {key, window: {focus: Boolean(open)} satisfies NodeWindow};
                        return DecorationSet.create(state.doc, [
                            Decoration.node(selection.from, selection.to, {}, spec),
                        ]);
                    }
                    const mapped = decorations.map(tr.mapping, tr.doc);
                    const onSelection = mapped
                        .find(selection.from, selection.to)
                        .some((decoration) => decoration.from === selection.from);
                    return onSelection ? mapped : DecorationSet.empty;
                },
            },
            props: {
                decorations: (state) => key.getState(state),
                handleKeyDown(view, event) {
                    if (event.key === 'Enter' && selected(view.state)) {
                        view.dispatch(setOpen(view.state.tr, true));
                        return true;
                    }
                    if (event.key === 'Escape' && isOpen(view.state)) {
                        view.dispatch(setOpen(view.state.tr, false));
                        return true;
                    }
                    return false;
                },
            },
        });
    const find = (decorations: readonly Decoration[]): NodeWindow | undefined =>
        decorations.find((decoration) => decoration.spec.key === key)?.spec.window;
    return {plugin, setOpen, find};
}
