import {TableCellSelection} from '@gravity-ui/markdown-editor/_/wysiwyg/utils/table/cell-selection/selection.js';
import {getLoggerFromState} from '@gravity-ui/markdown-editor/core';
import {Fragment, Slice} from '@gravity-ui/markdown-editor/pm/model.js';
import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';

import {LatexNodeName} from '../../LatexSpecs/const';
import {getLatexData, parseLatexFormulas} from '../../utils';

export const latexPastePlugin = () =>
    new Plugin({
        props: {
            handleDOMEvents: {
                paste(view, e: Event) {
                    const event = e as ClipboardEvent;
                    if (!event.clipboardData || view.state.selection.$from.parent.type.spec.code) {
                        return false;
                    }

                    const latexData = getLatexData(event.clipboardData);
                    if (!latexData) return false;

                    getLoggerFromState(view.state).event({
                        domEvent: 'paste',
                        event: 'paste-latex-from-code-editor',
                        editor: latexData.editor,
                        editorMode: latexData.mode,
                        empty: !latexData.value,
                        dataTypes: event.clipboardData.types,
                    });

                    const {tr, schema} = view.state;
                    const latexBlockType = schema.nodes[LatexNodeName.Block];

                    if (!latexBlockType) return false;

                    let fragment = Fragment.empty;
                    if (latexData.value) {
                        const formulas = parseLatexFormulas(latexData.value);

                        if (formulas.length > 0) {
                            const nodes = formulas.map((formula) =>
                                latexBlockType.create(null, schema.text(formula)),
                            );
                            fragment = Fragment.from(nodes);
                        }
                    }

                    if (tr.selection instanceof TableCellSelection) {
                        tr.replaceSelection(new Slice(fragment, 0, 0));
                    } else {
                        tr.replaceWith(tr.selection.from, tr.selection.to, fragment);
                    }

                    view.dispatch(tr.scrollIntoView());
                    e.preventDefault();
                    return true;
                },
            },
        },
    });
