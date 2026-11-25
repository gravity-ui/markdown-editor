import {type Extension, Prec} from '@codemirror/state';
import {type Command, type KeyBinding, keymap} from '@codemirror/view';

import {Action, formatter} from '../../shortcuts';
import type {TabFocusModeState} from '../../utils/tab-focus-mode';

export function createMarkupTabFocusMode(state: TabFocusModeState): {
    extension: Extension;
} {
    const toggle: Command = () => {
        state.toggle();
        return true;
    };
    const bindings: KeyBinding[] = [];
    const shortcut = formatter.toCM(Action.ToggleTabFocusMode);
    if (shortcut) {
        bindings.push({key: shortcut, run: toggle, stopPropagation: true});
    }

    return {
        extension: Prec.highest(keymap.of(bindings)),
    };
}
