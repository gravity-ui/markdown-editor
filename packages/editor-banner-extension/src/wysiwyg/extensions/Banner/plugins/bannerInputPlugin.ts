import {NodeSelection, Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {bannerImageTokenName} from '@gravity-ui/markdown-plugin-banner';

// The banner has no place for text where the image stands: typing over it would only delete it.
export const bannerInputPlugin = () =>
    new Plugin({
        props: {
            handleTextInput: ({state: {selection}}) =>
                selection instanceof NodeSelection &&
                selection.node.type.name === bannerImageTokenName,
        },
    });
