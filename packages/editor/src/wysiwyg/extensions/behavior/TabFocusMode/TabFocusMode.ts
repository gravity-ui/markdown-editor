import {type Command, Plugin} from 'prosemirror-state';

import {Action as ShortcutAction, formatter} from 'src/common/shortcuts';
import type {TabFocusModeState} from 'src/common/utils/tab-focus-mode';
import type {ExtensionAuto, Keymap} from 'src/wysiwyg/core';
import {withLogAction} from 'src/wysiwyg/utils/keymap';

/** @internal */
export const TabFocusMode: ExtensionAuto<{
    state: TabFocusModeState;
    attributes: () => Record<string, string>;
}> = (builder, {state, attributes}) => {
    const toggle: Command = () => {
        state.toggle();
        return true;
    };

    builder.addKeymap(() => {
        const shortcut = formatter.toPM(ShortcutAction.ToggleTabFocusMode);
        const bindings: Keymap = {};
        if (shortcut) {
            bindings[shortcut] = withLogAction('toggleTabFocusMode', toggle);
        }
        return bindings;
    }, builder.Priority.Highest);
    builder.addPlugin(
        () =>
            new Plugin({
                props: {
                    handleDOMEvents: {
                        keydown(_view, event) {
                            // In focus mode, leave Tab navigation to the browser and parent handlers.
                            // Include Ctrl/Alt/Meta+Tab to match CodeMirror.
                            // https://github.com/codemirror/view/blob/fbff59ba004d80d8c914f64c42586387b08706ac/src/input.ts#L129-L130
                            return state.getMode() === 'focus' && event.key === 'Tab';
                        },
                    },
                },
            }),
        builder.Priority.Highest,
    );
    builder.addPlugin(() => new Plugin({props: {attributes}}), builder.Priority.Lowest);
};
