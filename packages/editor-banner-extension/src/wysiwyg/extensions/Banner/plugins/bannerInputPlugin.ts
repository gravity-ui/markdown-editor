import type {ResolvedPos} from '@gravity-ui/markdown-editor/pm/model.js';
import {type EditorState, NodeSelection, Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {
    bannerContentTokenName,
    bannerImageTokenName,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

// The banner has no place for text where the image stands: typing over it would only delete it.
const isImageSelected = ({selection}: EditorState) =>
    selection instanceof NodeSelection && selection.node.type.name === bannerImageTokenName;

// The trigger of the folding heading input rule; the description does not accept folding headings.
const foldingHeadingInput = /^#{1,6}\+\s$/;

const keepsTypedText = ($from: ResolvedPos, text: string) =>
    $from.parent.type.name === bannerTitleTokenName ||
    ($from.node(-1).type.name === bannerContentTokenName &&
        foldingHeadingInput.test($from.parent.textBetween(0, $from.parentOffset) + text));

// Precedes the Markdown input rules: they turn typed syntax into marks and blocks.
export const bannerInputPlugin = () =>
    new Plugin({
        props: {
            handleTextInput: (view, from, to, text) => {
                if (isImageSelected(view.state)) return true;
                if (!keepsTypedText(view.state.doc.resolve(from), text)) return false;
                view.dispatch(view.state.tr.insertText(text, from, to));
                return true;
            },
        },
    });
