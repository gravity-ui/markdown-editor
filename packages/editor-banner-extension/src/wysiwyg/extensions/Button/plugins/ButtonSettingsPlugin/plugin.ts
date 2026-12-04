import {
    type EditorState,
    NodeSelection,
    Plugin,
    PluginKey,
    type Transaction,
} from '@gravity-ui/markdown-editor/pm/state.js';
import {Decoration, DecorationSet} from '@gravity-ui/markdown-editor/pm/view.js';

import {buttonNodeType} from '../../ButtonSpecs';

const key = new PluginKey<DecorationSet>('button-settings');

export type ButtonSettingsWindow = {focus: boolean};

const selectedButton = ({selection, schema}: EditorState) =>
    selection instanceof NodeSelection && selection.node.type === buttonNodeType(schema)
        ? selection
        : null;

const isSettingsOpen = (state: EditorState) => Boolean(key.getState(state)?.find().length);

/** `true` opens the window with the focus inside; `false` closes it. */
export const setButtonSettingsOpen = (tr: Transaction, open: boolean) => tr.setMeta(key, open);

/** The button view shows its settings window by this decoration. */
export const buttonSettingsWindow = (
    decorations: readonly Decoration[],
): ButtonSettingsWindow | undefined =>
    decorations.find((decoration) => decoration.spec.buttonSettings)?.spec.buttonSettings;

export const buttonSettingsPlugin = () =>
    new Plugin<DecorationSet>({
        key,
        state: {
            init: () => DecorationSet.empty,
            apply(tr, decorations, oldState, state) {
                const selection = selectedButton(state);
                const open: boolean | undefined = tr.getMeta(key);
                if (!selection || open === false) return DecorationSet.empty;
                // A newly selected button shows the window and leaves the focus in the editor.
                if (open || (tr.selectionSet && !oldState.selection.eq(selection))) {
                    const buttonSettings: ButtonSettingsWindow = {focus: Boolean(open)};
                    return DecorationSet.create(state.doc, [
                        Decoration.node(selection.from, selection.to, {}, {buttonSettings}),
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
                if (event.key === 'Enter' && selectedButton(view.state)) {
                    view.dispatch(setButtonSettingsOpen(view.state.tr, true));
                    return true;
                }
                if (event.key === 'Escape' && isSettingsOpen(view.state)) {
                    view.dispatch(setButtonSettingsOpen(view.state.tr, false));
                    return true;
                }
                return false;
            },
        },
    });
