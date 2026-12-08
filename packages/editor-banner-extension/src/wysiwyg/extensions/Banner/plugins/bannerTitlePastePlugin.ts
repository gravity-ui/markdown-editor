import {clipboardUtils, trackTransactionMetrics} from '@gravity-ui/markdown-editor';
import {type EditorState, Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {bannerTitleTokenName} from '@gravity-ui/markdown-plugin-banner';

import {singleLine} from '../../../utils/directive';

const {DataTransferType} = clipboardUtils;

const inTitle = ({selection: {$from, $to}}: EditorState) =>
    $from.parent.type.name === bannerTitleTokenName && $from.sameParent($to);

/** Text pasted into the title stays in it as one line. Precedes the clipboard plugin of the core. */
export const bannerTitlePastePlugin = () =>
    new Plugin({
        props: {
            handleDOMEvents: {
                paste: (view, event) => {
                    const data = event.clipboardData;
                    if (!data || data.files.length || !inTitle(view.state)) return false;
                    const text = singleLine(data.getData(DataTransferType.Text)).trim();
                    if (!text) return false;
                    event.preventDefault();
                    const tr = view.state.tr
                        .insertText(text)
                        .scrollIntoView()
                        .setMeta('uiEvent', 'paste');
                    view.dispatch(
                        trackTransactionMetrics(tr, 'paste', {
                            clipboardDataFormat: DataTransferType.Text,
                        }),
                    );
                    return true;
                },
            },
        },
    });
