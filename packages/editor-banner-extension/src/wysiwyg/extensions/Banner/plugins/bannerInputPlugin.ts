import {type EditorState, NodeSelection, Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {bannerContentTokenName} from '@gravity-ui/markdown-plugin-banner';

import {bannerNodeName} from '../BannerSpecs/const';

// The banner has no place for text or a new block where a selected part stands: typing or Enter
// over the part would only remove it.
const isPartSelected = ({selection}: EditorState) =>
    selection instanceof NodeSelection && selection.$from.parent.type.name === bannerNodeName;

// The trigger of the folding heading input rule; the description does not accept folding headings.
const foldingHeadingInput = /^#{1,6}\+\s$/;

// Precedes the folding heading input rule.
export const bannerInputPlugin = () =>
    new Plugin({
        props: {
            handleTextInput: (view, from, to, text) => {
                if (isPartSelected(view.state)) return true;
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
            handleKeyDown: ({state}, event) => event.key === 'Enter' && isPartSelected(state),
        },
    });
