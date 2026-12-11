import '@diplodoc/quote-link-extension/runtime';
import {linkType} from '@gravity-ui/markdown-editor/_/extensions/markdown/Link/LinkSpecs/const.js';
import {isMarkActive} from '@gravity-ui/markdown-editor/_/utils/marks.js';
import {wrappingInputRule} from '@gravity-ui/markdown-editor/_/utils/rulebuilders.js';
import type {Action, ExtensionAuto} from '@gravity-ui/markdown-editor/core';
import type {NodeType} from '@gravity-ui/markdown-editor/pm/model.js';
import {hasParentNodeOfType} from '@gravity-ui/markdown-editor/pm/utils.js';

import {QuoteLinkSpecs} from './QuoteLinkSpecs/QuoteLinkSpecs';
import {quoteLinkType} from './QuoteLinkSpecs/const';
import {addQuoteLink} from './commands/addQuoteLink';
import {toggleQuote} from './commands/toggleQuote';

import './QuoteLink.scss';
import '@diplodoc/quote-link-extension/runtime/styles.css';

const quoteLinkAction = 'quoteLink';
const addLinkToQuoteLinkAction = 'addLinkToQuoteLink';

export const QuoteLink: ExtensionAuto = (builder) => {
    builder.use(QuoteLinkSpecs);

    builder.addInputRules(({schema}) => ({
        rules: [quoteLinkInputRule(quoteLinkType(schema))],
    }));

    builder.addAction(quoteLinkAction, ({schema}) => {
        const quoteLink = quoteLinkType(schema);

        return {
            isActive: (state) => hasParentNodeOfType(quoteLink)(state.selection),
            isEnable: toggleQuote,
            run: toggleQuote,
        };
    });

    builder.addAction(addLinkToQuoteLinkAction, (deps) => ({
        isActive: (state) => Boolean(isMarkActive(state, linkType(state.schema))),
        isEnable: addQuoteLink(deps),
        run: addQuoteLink(deps),
    }));
};

/**
 * Given a quoteLink node type, returns an input rule that turns `"> "`
 * at the start of a textblock into a quoteLink.
 */
function quoteLinkInputRule(nodeType: NodeType) {
    return wrappingInputRule(/^\s*>\s$/, nodeType);
}

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [quoteLinkAction]: Action;
            [addLinkToQuoteLinkAction]: Action;
        }
    }
}
