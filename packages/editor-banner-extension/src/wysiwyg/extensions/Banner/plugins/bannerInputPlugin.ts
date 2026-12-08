import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';

// Precedes the command menu trigger, whose `/` in the actions leaves an empty undo step.
// TODO: the command menu should not handle `/` where the menu is not available.
export const bannerInputPlugin = () =>
    new Plugin({
        props: {
            handleTextInput: ({state}, from) => {
                const {parent} = state.doc.resolve(from);
                return (
                    parent.inlineContent &&
                    !parent.type.contentMatch.matchType(state.schema.nodes.text)
                );
            },
        },
    });
