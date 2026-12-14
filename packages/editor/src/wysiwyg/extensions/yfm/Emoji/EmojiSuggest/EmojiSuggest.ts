import type {EditorState} from 'prosemirror-state';

import type {Action, ExtensionAuto} from '../../../../core';
import {canStartInlineInsert} from '../../../../utils/schema';
import {
    Autocomplete,
    type AutocompleteItem,
    openAutocomplete,
} from '../../../behavior/Autocomplete';
import {EmojiConsts, type EmojiSpecsOptions} from '../EmojiSpecs';

import {EmojiHandler} from './EmojiHandler';
import {DecoClassName} from './const';

const emojiSuggestActionName = 'openEmojiSuggest';
type EmojiSuggestActionAttrs = {text?: string};

export const EmojiSuggest: ExtensionAuto<EmojiSpecsOptions> = (builder, {defs, shortcuts}) => {
    if (!defs) return;

    if (!builder.context.has('autocomplete')) {
        builder.use(Autocomplete);
    }

    const item: AutocompleteItem = {
        trigger: {
            name: 'emoji',
            trigger: /(?:^|\s)(:)$/,
            allArrowKeys: false,
            cancelOnFirstSpace: true,
            decorationAttrs: {class: DecoClassName},
        },
        handler: new EmojiHandler({defs, shortcuts}),
    };

    builder.context.get('autocomplete')!.add(item);

    builder.addAction(emojiSuggestActionName, () => {
        const canOpen = (state: EditorState) =>
            canStartInlineInsert(
                state.selection,
                EmojiConsts.nodeType(state.schema).create({[EmojiConsts.NodeAttrs.Markup]: ''}),
            );
        return {
            isEnable: canOpen,
            run: (state, _d, view, attrs?: EmojiSuggestActionAttrs) => {
                if (canOpen(state)) openAutocomplete(view, ':', attrs?.text);
            },
        };
    });
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [emojiSuggestActionName]: Action<EmojiSuggestActionAttrs>;
        }
    }
}
