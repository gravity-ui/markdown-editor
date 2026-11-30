import {type Extension, Facet, Prec} from '@codemirror/state';
import {type Command, EditorView, type KeyBinding, keymap} from '@codemirror/view';

import {getTabFocusModeAttributes} from 'src/utils/tab-focus-mode-attributes';

import {Action, formatter} from '../../shortcuts';
import type {TabFocusModeState} from '../../utils/tab-focus-mode';

export const TabFocusModeEnabledFacet = Facet.define<boolean, boolean>({
    combine: (values) => values.includes(true),
    static: true,
});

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
        extension: [
            TabFocusModeEnabledFacet.of(true),
            Prec.highest(keymap.of(bindings)),
            Prec.lowest(EditorView.contentAttributes.of(getTabFocusModeAttributes)),
        ],
    };
}
