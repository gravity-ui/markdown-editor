import {isTextSelection} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/selection.js';
import {keydownHandler} from '@gravity-ui/markdown-editor/pm/keymap.js';
import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {Decoration, DecorationSet} from '@gravity-ui/markdown-editor/pm/view.js';

import {latexNodeViewClass} from '../../LatexNodeView/const';
import {LatexNodeName} from '../../LatexSpecs/const';
import {moveCursorLeftOfLatexInline} from '../../commands/moveCursorLeftOfLatexInline';
import {moveCursorRightOfLatexInline} from '../../commands/moveCursorRightOfLatexInline';

import {LATEX_ACTIVE_DECO} from './const';

export const latexSelectionPlugin = () =>
    new Plugin({
        props: {
            handleKeyDown: keydownHandler({
                ArrowRight: moveCursorRightOfLatexInline,
                ArrowLeft: moveCursorLeftOfLatexInline,
            }),
            decorations: (state) => {
                const {selection} = state;
                if (isTextSelection(selection)) {
                    const decorations: Decoration[] = [];
                    state.doc.nodesBetween(selection.from, selection.to, (node, pos) => {
                        const typeName = node.type.name;
                        if (typeName === LatexNodeName.Inline || typeName === LatexNodeName.Block) {
                            decorations.push(
                                Decoration.node(
                                    pos,
                                    pos + node.nodeSize,
                                    {
                                        class: `${latexNodeViewClass()}_active`,
                                    },
                                    {[LATEX_ACTIVE_DECO]: true},
                                ),
                            );
                        }
                    });
                    if (decorations.length) {
                        return DecorationSet.create(state.doc, decorations);
                    }
                }
                return DecorationSet.empty;
            },
        },
    });
