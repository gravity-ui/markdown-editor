import type {EditorState} from 'prosemirror-state';
import type {EditorView} from 'prosemirror-view';

import {BaseTooltipPluginView} from 'src/wysiwyg/react-utils/plugins/BaseTooltip';

import {codeBlockType} from '../../CodeBlockSpecs';
import {getCodeBlockLangsState} from '../plugins/codeBlockLangsPlugin';

import {CodeBlockToolbar} from './CodeBlockToolbar';

import './TooltipView.scss';

class CodeBlockTooltip extends BaseTooltipPluginView {
    update(view: EditorView, previous?: EditorState) {
        super.update(view);
        // Loading languages does not change the selected node.
        if (
            this.currentNode &&
            previous &&
            getCodeBlockLangsState(previous) !== getCodeBlockLangsState(view.state)
        ) {
            this.render();
        }
    }
}

export const codeLangSelectTooltipViewCreator = (view: EditorView) => {
    return new CodeBlockTooltip(view, {
        idPrefix: 'code-block-tooltip',
        nodeType: codeBlockType(view.state.schema),
        popupPlacement: ['bottom', 'top'],
        content: (editorView, {node, pos}, _onChange, _forceEdit, _onOutsideClick, rerender) => {
            const {langItems, aliasMapping} = getCodeBlockLangsState(editorView.state);

            return (
                <CodeBlockToolbar
                    pos={pos}
                    node={node}
                    editorView={editorView}
                    mapping={aliasMapping}
                    langItems={langItems}
                    rerenderTooltip={rerender}
                />
            );
        },
    });
};
