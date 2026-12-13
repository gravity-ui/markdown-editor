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
import {cbAction, codeBlockType} from './const';
import {codeBlockPastePlugin} from './plugins/codeBlockPastePlugin';

export {resetCodeblock} from './commands';
export {codeBlockNodeName, CodeBlockNodeAttr, codeBlockType} from './CodeBlockSpecs';

export type CodeBlockOptions = Omit<CodeBlockSpecsOptions, 'nodeview'> & {
    nodeview?: NodeViewFactory;
    codeBlockKey?: string | null;
    langs?: HighlightLangMap;
    /**
     * Show the line wrapping toggle in the code block toolbar.
     * @default false
     */
    lineWrappingToggle?: boolean;
};

export const CodeBlock: ExtensionAuto<CodeBlockOptions> = (builder, opts) => {
    const {nodeview, codeBlockKey, langs, lineWrappingToggle, lineNumbersByDefault} = opts;

    builder.use(CodeBlockSpecs, {lineNumbersByDefault});
    if (nodeview) {
        builder.addNodeView(codeBlockNodeName, nodeview);
    }

    builder.addKeymap((deps) => {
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

    if (isFunction(langs)) {
        builder.use(langs);
    } else {
        builder.use(CodeBlockHighlight, {langs, lineWrappingToggle});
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
