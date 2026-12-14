import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {bannerActionsTokenName} from '@gravity-ui/markdown-plugin-banner';

// Precedes the command menu trigger, whose `/` in the actions leaves an empty undo step.
// TODO: the command menu should not handle `/` where the menu is not available.
export const bannerInputPlugin = () =>
    new Plugin({
        props: {
            handleTextInput: ({state}, from, to, text) => {
                const {parent} = state.doc.resolve(from);
                if (parent.type.name === bannerActionsTokenName)
                    return from !== to || Boolean(text.trim());
                return (
                    parent.inlineContent &&
                    !parent.type.contentMatch.matchType(state.schema.nodes.text)
                );
            },
        },
    });
