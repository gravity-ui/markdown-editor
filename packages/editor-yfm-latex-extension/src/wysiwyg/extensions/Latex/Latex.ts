import {inlineNodeInputRule} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/inputrules.js';
import {textblockTypeInputRule} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/rulebuilders.js';
import {
    canReplaceInlineInTextblock,
    setAllowedBlockType,
} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/schema.js';
import {isTextSelection} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/selection.js';
import type {Action, ExtensionAuto} from '@gravity-ui/markdown-editor/core';
import {chainCommands} from '@gravity-ui/markdown-editor/pm/commands.js';
import {type Command, TextSelection} from '@gravity-ui/markdown-editor/pm/state.js';
import {hasParentNodeOfType} from '@gravity-ui/markdown-editor/pm/utils.js';

import {LatexBlockNodeView} from './LatexNodeView/LatexBlockNodeView';
import {LatexInlineNodeView} from './LatexNodeView/LatexInlineNodeView';
import type {KatexOptions} from './LatexNodeView/types';
import {LatexSpecsExtension} from './LatexSpecs/LatexSpecs';
import {LatexNodeName, LatexNodeType} from './LatexSpecs/const';
import {ignoreIfCursorInsideLatexInline} from './commands/ignoreIfCursorInsideLatexInline';
import {moveCursorLeftOfLatexInline} from './commands/moveCursorLeftOfLatexInline';
import {removeEmptyLatexInlineIfCursorIsAtBeginning} from './commands/removeEmptyLatexInlineIfCursorIsAtBeginning';
import {latexPastePlugin} from './plugins/LatexPastePlugin/LatexPastePlugin';
import {latexSelectionPlugin} from './plugins/LatexSelectionPlugin/LatexSelectionPlugin';

import './Latex.scss';

const latexInlineAction = 'addLatexInline';
const latexBlockAction = 'toLatexBlock';

const latexInlineTemplate = 'f(x)=';

export type LatexExtensionOptions = {
    /** Loads the LaTeX runtime when a formula view is created. Required. */
    loadRuntimeScript: () => void;
    /** Processes the rendered HTML. By default the runtime keeps it as is. */
    sanitize?: (content: string) => string;
    /** Options passed to KaTeX. Defaults to the LaTeX runtime settings. */
    katexOptions?: KatexOptions;
};

export const LatexExtension: ExtensionAuto<LatexExtensionOptions> = (builder, opts) => {
    builder.use(LatexSpecsExtension);

    const nodeViewOptions = () => {
        const reactRenderer = builder.context.get('reactrenderer');
        if (!reactRenderer) throw new Error('LaTeX needs the React renderer');
        return {...opts, reactRenderer};
    };

    builder.addKeymap(() => ({
        Enter: ignoreIfCursorInsideLatexInline, // ignore breaks in inline LaTeX
        Backspace: chainCommands(
            removeEmptyLatexInlineIfCursorIsAtBeginning,
            moveCursorLeftOfLatexInline,
        ),
    }));

    builder
        .addPlugin(latexPastePlugin, builder.Priority.VeryHigh)
        .addPlugin(latexSelectionPlugin)
        .addNodeView(
            LatexNodeName.Inline,
            () => (node) => new LatexInlineNodeView(node, nodeViewOptions()),
        )
        .addNodeView(
            LatexNodeName.Block,
            () => (node) => new LatexBlockNodeView(node, nodeViewOptions()),
        )
        .addInputRules((deps) => ({
            rules: [
                textblockTypeInputRule(/^\$\$\s$/, LatexNodeType.Block(deps.schema)),
                inlineNodeInputRule(/\$[^$\s]+\$$/, (match) =>
                    LatexNodeType.Inline(deps.schema).create(
                        null,
                        deps.schema.text(match.replace(/\$/g, '')),
                    ),
                ),
            ],
        }));
    builder
        .addAction(latexInlineAction, (deps) => {
            const type = LatexNodeType.Inline(deps.schema);
            const emptyFormula = type.create();
            const cmd: Command = (state, dispatch) => {
                const {selection} = state;
                if (
                    !isTextSelection(selection) ||
                    !canReplaceInlineInTextblock(selection, emptyFormula)
                ) {
                    return false;
                }
                if (dispatch) {
                    const {from, to} = selection;
                    const text = state.doc.textBetween(from, to) || latexInlineTemplate;
                    const tr = state.tr;
                    selection.replaceWith(tr, type.create(null, state.schema.text(text)));
                    dispatch(tr.setSelection(TextSelection.create(tr.doc, from + text.length + 1)));
                }
                return true;
            };
            return {
                isActive: (state) => hasParentNodeOfType(type)(state.selection),
                isEnable: cmd,
                run: cmd,
            };
        })
        .addAction(latexBlockAction, (deps) => {
            const type = LatexNodeType.Block(deps.schema);
            const cmd = setAllowedBlockType(type);
            return {
                isActive: (state) => hasParentNodeOfType(type)(state.selection),
                isEnable: cmd,
                run: cmd,
            };
        });
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [latexInlineAction]: Action;
            [latexBlockAction]: Action;
        }
    }
}
