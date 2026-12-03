import type {EditorState} from 'prosemirror-state';
import type {EditorView} from 'prosemirror-view';

import type {Action, ActionSpec} from '../types/actions';

function isAllowedAtSelection(state: EditorState, actionName: string): boolean {
    const {$from} = state.selection;
    for (let depth = $from.depth; depth >= 0; depth--) {
        const {allowedActions} = $from.node(depth).type.spec;
        if (allowedActions) return allowedActions.includes(actionName);
    }
    return true;
}

export function bindActions<Keys extends string = string>(rawActions: Record<Keys, ActionSpec>) {
    return function (view: EditorView): Record<Keys, Action<Record<string, unknown>>> {
        return Object.entries<ActionSpec>(rawActions).reduce(
            (acc, [key, spec]) => {
                acc[key as Keys] = {
                    isActive: () => spec.isActive?.(view.state) ?? false,
                    isEnable: (arg) =>
                        isAllowedAtSelection(view.state, key) &&
                        spec.isEnable(view.state, undefined, view, arg),
                    run: (arg) => spec.run(view.state, view.dispatch, view, arg),
                    meta: () => spec.meta?.(view.state),
                };

                return acc;
            },
            {} as Record<Keys, Action<Record<string, unknown>>>,
        );
    };
}
