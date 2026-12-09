import {chainCommands, wrapIn} from 'prosemirror-commands';
import type {NodeType} from 'prosemirror-model';
import type {Command} from 'prosemirror-state';
// @ts-ignore // TODO: fix cjs build
import {hasParentNodeOfType} from 'prosemirror-utils';

import type {Action, ExtensionAuto} from '../../../core';
import {withLogAction} from '../../../utils/keymap';
import {wrappingInputRule} from '../../../utils/rulebuilders';
import {allowsBlockAtCursor} from '../../../utils/schema';

import {BlockquoteSpecs, blockquoteType} from './BlockquoteSpecs';
import {joinPrevQuote, liftFromQuote, toggleQuote} from './commands';

export {blockquoteNodeName, blockquoteType} from './const';
const bqAction = 'quote';

export type BlockquoteOptions = {
    qouteKey?: string | null;
};

export const Blockquote: ExtensionAuto<BlockquoteOptions> = (builder, opts) => {
    builder.use(BlockquoteSpecs);

    if (opts?.qouteKey) {
        const {qouteKey} = opts;
        builder.addKeymap(({schema}) => {
            const type = blockquoteType(schema);
            const wrap = wrapIn(type);
            const command: Command = (state, dispatch, view) =>
                allowsBlockAtCursor(state.selection, type) && wrap(state, dispatch, view);
            return {[qouteKey]: withLogAction('blockquote', command)};
        });
    }

    builder.addKeymap(() => ({
        Backspace: chainCommands(liftFromQuote, joinPrevQuote),
    }));

    builder.addInputRules(({schema}) => ({rules: [blockQuoteRule(blockquoteType(schema))]}));

    builder.addAction(bqAction, ({schema}) => {
        const bq = blockquoteType(schema);
        return {
            isActive: (state) => hasParentNodeOfType(bq)(state.selection),
            isEnable: toggleQuote,
            run: toggleQuote,
        };
    });
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [bqAction]: Action;
        }
    }
}

/**
 * Given a blockquote node type, returns an input rule that turns `"> "`
 * at the start of a textblock into a blockquote.
 */
function blockQuoteRule(nodeType: NodeType) {
    return wrappingInputRule(/^\s*>\s$/, nodeType);
}
