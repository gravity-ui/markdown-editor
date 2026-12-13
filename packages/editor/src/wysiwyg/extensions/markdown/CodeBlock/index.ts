import isFunction from 'es-toolkit/compat/isFunction';

import type {Action, ExtensionAuto, Keymap, NodeViewFactory} from '#core';
import type {NodeType} from '#pm/model';
import {hasParentNodeOfType} from '#pm/utils';
import {ActionName} from 'src/common/toolbars/action-names';
import {withLogAction} from 'src/wysiwyg/utils/keymap';
import {textblockTypeInputRule} from 'src/wysiwyg/utils/rulebuilders';

import {CodeBlockHighlight, type HighlightLangMap} from './CodeBlockHighlight/CodeBlockHighlight';
import {CodeBlockSpecs, type CodeBlockSpecsOptions, codeBlockNodeName} from './CodeBlockSpecs';
import {newlineInCode, resetCodeblock, setCodeBlockType} from './commands';
import {cbAction, codeBlockType, lineNumbersOptionsDefault} from './const';
import {codeBlockPastePlugin} from './plugins/codeBlockPastePlugin';

export {resetCodeblock} from './commands';
export {codeBlockNodeName, CodeBlockNodeAttr, codeBlockType} from './CodeBlockSpecs';

export type CodeBlockOptions = Omit<CodeBlockSpecsOptions, 'nodeview'> & {
    nodeview?: NodeViewFactory;
    codeBlockKey?: string | null;
    langs?: HighlightLangMap;
    /** Configure line wrapping toggle in code block */
    lineWrapping?: {
        /**
         * Enable line wrapping toggling in code block
         * @default false
         */
        enabled?: boolean;
    };
};

export const CodeBlock: ExtensionAuto<CodeBlockOptions> = (builder, opts) => {
    const optsNormalized: CodeBlockOptions = {
        ...opts,
        lineWrapping: {
            enabled: opts.lineWrapping?.enabled || false,
        },
        lineNumbers: {
            enabled:
                typeof opts.lineNumbers?.enabled === 'boolean'
                    ? opts.lineNumbers.enabled
                    : lineNumbersOptionsDefault.enabled,
            showByDefault:
                typeof opts.lineNumbers?.showByDefault === 'boolean'
                    ? opts.lineNumbers.showByDefault
                    : lineNumbersOptionsDefault.showByDefault,
        },
    };

    const {nodeview, ...specsOptions} = optsNormalized;
    builder.use(CodeBlockSpecs, specsOptions);
    if (nodeview) {
        builder.addNodeView(codeBlockNodeName, nodeview);
    }

    builder.addKeymap((deps) => {
        const {codeBlockKey} = optsNormalized;
        const bindings: Keymap = {Enter: newlineInCode, Backspace: resetCodeblock};
        if (codeBlockKey) {
            bindings[codeBlockKey] = withLogAction(ActionName.codeBlock, setCodeBlockType(deps));
        }
        return bindings;
    });

    builder.addInputRules(({schema}) => ({rules: [codeBlockRule(codeBlockType(schema))]}));
    builder.addAction(cbAction, (deps) => {
        const cb = codeBlockType(deps.schema);
        return {
            isActive: (state) => hasParentNodeOfType(cb)(state.selection),
            isEnable: setCodeBlockType(deps),
            run: setCodeBlockType(deps),
        };
    });

    builder.addPlugin(codeBlockPastePlugin, builder.Priority.High);

    if (isFunction(optsNormalized.langs)) {
        builder.use(optsNormalized.langs);
    } else {
        builder.use(CodeBlockHighlight, {
            langs: optsNormalized.langs,
            lineNumbers: optsNormalized.lineNumbers,
            lineWrapping: optsNormalized.lineWrapping,
        });
    }
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [cbAction]: Action;
        }
    }
}

// Given a code block node type, returns an input rule that turns a
// textblock starting with three backticks into a code block.
function codeBlockRule(nodeType: NodeType) {
    return textblockTypeInputRule(/^```$/, nodeType);
}
