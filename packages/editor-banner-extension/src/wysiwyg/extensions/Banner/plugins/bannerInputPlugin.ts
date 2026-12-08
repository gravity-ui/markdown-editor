import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {bannerContentTokenName} from '@gravity-ui/markdown-plugin-banner';

// The trigger of the folding heading input rule; the description does not accept folding headings.
const foldingHeadingInput = /^#{1,6}\+\s$/;

// Precedes the folding heading input rule.
export const bannerInputPlugin = () =>
    new Plugin({
        props: {
            handleTextInput: (view, from, to, text) => {
                const $from = view.state.doc.resolve(from);
                const startsFoldingHeading =
                    $from.depth > 0 &&
                    $from.node(-1).type.name === bannerContentTokenName &&
                    foldingHeadingInput.test(
                        $from.parent.textBetween(0, $from.parentOffset) + text,
                    );
                if (!startsFoldingHeading) return false;
                view.dispatch(view.state.tr.insertText(text, from, to));
                return true;
            },
        },
    });
