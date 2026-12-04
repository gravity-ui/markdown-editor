import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {bannerTitleTokenName} from '@gravity-ui/markdown-plugin-banner';

// Precedes the Markdown input rules: they turn typed syntax into marks and blocks.
export const bannerTitleInputPlugin = () =>
    new Plugin({
        props: {
            handleTextInput: (view, from, to, text) => {
                if (view.state.doc.resolve(from).parent.type.name !== bannerTitleTokenName) {
                    return false;
                }
                view.dispatch(view.state.tr.insertText(text, from, to));
                return true;
            },
        },
    });
