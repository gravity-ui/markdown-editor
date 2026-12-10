import {
    canReplaceInlineInTextblock,
    inlineNodeInputRule,
    isTextSelection,
    setAllowedBlockType,
} from '@gravity-ui/markdown-editor';
import {textblockTypeInputRule} from '@gravity-ui/markdown-editor/_/utils/rulebuilders.js';
import type {Action, ExtensionAuto} from '@gravity-ui/markdown-editor/core';
import {chainCommands} from '@gravity-ui/markdown-editor/pm/commands';
import {type Command, TextSelection} from '@gravity-ui/markdown-editor/pm/state';
import {hasParentNodeOfType} from '@gravity-ui/markdown-editor/pm/utils';

import {MathSpecs} from './MathSpecs';
import {
    ignoreIfCursorInsideMathInline,
    moveCursorLeftOfMathInline,
    removeEmptyMathInlineIfCursorIsAtBeginning,
} from './commands';
import {mathBType, mathIType} from './const';
import {latexPastePlugin} from './latex-paste-plugin';
import {type MathNodeViewOptions, mathViewAndEditPlugin} from './view-and-edit';

import './index.scss';

const mathIAction = 'addMathInline';
const mathBAction = 'toMathBlock';

const mathITemplate = 'f(x)=';

export type MathOptions = Pick<
    MathNodeViewOptions,
    'loadRuntimeScript' | 'sanitize' | 'katexOptions'
>;

export const Math: ExtensionAuto<MathOptions> = (builder, opts) => {
    builder.use(MathSpecs);

    builder.addKeymap(() => ({
        Enter: ignoreIfCursorInsideMathInline, // ignore breaks in math inline
        Backspace: chainCommands(
            removeEmptyMathInlineIfCursorIsAtBeginning,
            moveCursorLeftOfMathInline,
        ),
    }));

    builder
        .addPlugin(latexPastePlugin, builder.Priority.VeryHigh)
        .addPlugin(() =>
            mathViewAndEditPlugin({
                ...opts,
                reactRenderer: builder.context.get('reactrenderer')!,
            }),
        )
        .addInputRules((deps) => ({
            rules: [
                textblockTypeInputRule(/^\$\$\s$/, mathBType(deps.schema)),
                inlineNodeInputRule(/\$[^$\s]+\$$/, (match) =>
                    mathIType(deps.schema).create(null, deps.schema.text(match.replace(/\$/g, ''))),
                ),
            ],
        }));
    builder
        .addAction(mathIAction, (deps) => {
            const type = mathIType(deps.schema);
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
                    const text = state.doc.textBetween(from, to) || mathITemplate;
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
        .addAction(mathBAction, (deps) => {
            const type = mathBType(deps.schema);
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
            [mathIAction]: Action;
            [mathBAction]: Action;
        }
    }
}
