import {chainCommands, toggleMark} from 'prosemirror-commands';
import {type Command, NodeSelection, TextSelection} from 'prosemirror-state';

import {isNodeSelection} from 'src/wysiwyg/utils/selection';

import type {ActionSpec, ExtensionDeps} from '../../../../core';
import {isMarkActive} from '../../../../utils/marks';
import {type ImageRendererState, imageRendererKey} from '../../../yfm/ImgSize/const';
import {imageType} from '../../Image/ImageSpecs';
import {LinkAttr, linkType} from '../LinkSpecs';
import {addLinkPlaceholder} from '../PlaceholderWidget/commands';
import {removeLink} from '../commands';

export const addEmptyLink: Command = (state, dispatch) => {
    const linkMarkType = linkType(state.schema);
    const {selection} = state;
    const {nodeAfter} = selection.$from;
    if (
        !(selection instanceof TextSelection || selection instanceof NodeSelection) ||
        selection.empty ||
        (isNodeSelection(selection) && selection.node.type !== imageType(state.schema)) ||
        (!(nodeAfter?.isInline && nodeAfter?.isAtom) && !nodeAfter?.isText)
    )
        return false;
    const {$from, $to} = selection;
    // text selection inside one text node
    if ($from.parent !== $to.parent) return false;
    if (selection instanceof TextSelection && isWhitespaceOnlySelection(selection)) return false;

    let tr = state.tr;
    const toggleResult = toggleMark(linkMarkType, {
        [LinkAttr.Href]: '',
        [LinkAttr.IsPlaceholder]: true,
    })(state, (_tr) => {
        tr = _tr;
    });
    if (!toggleResult) return false;
    tr.scrollIntoView();
    if (selection instanceof NodeSelection) {
        tr.setSelection(NodeSelection.create(tr.doc, $to.pos - 1));

        if (selection.node.type === imageType(state.schema)) {
            const meta: ImageRendererState = {linkAdded: true};
            tr.setMeta(imageRendererKey, meta);
        }
    } else {
        // Keep leaf offsets intact while treating trailing line breaks as whitespace.
        const selectedText = state.doc.textBetween($from.pos, $to.pos, '', (node) =>
            node.type.spec.isBreak ? '\n' : '\uFFFC',
        );
        const countOfWhitespacesAtEnd = selectedText.length - selectedText.trimEnd().length;
        const countOfWhitespacesAtStart = selectedText.length - selectedText.trimStart().length;
        // toggleMark trims text-node whitespace, but leaves marks on edge line breaks.
        tr.removeMark($from.pos, $from.pos + countOfWhitespacesAtStart, linkMarkType);
        tr.removeMark($to.pos - countOfWhitespacesAtEnd, $to.pos, linkMarkType);
        tr.setSelection(TextSelection.create(tr.doc, $to.pos - countOfWhitespacesAtEnd - 1));
    }
    dispatch?.(tr);
    return true;
};

export const addLinkCmd2 = (deps: ExtensionDeps): Command =>
    chainCommands(removeLink, addEmptyLink, addLinkPlaceholder(deps));

export const linkActionSpec2 = (deps: ExtensionDeps): ActionSpec => ({
    isActive: (state) => Boolean(isMarkActive(state, linkType(state.schema))),
    isEnable: addLinkCmd2(deps),
    run: addLinkCmd2(deps),
});

function isWhitespaceOnlySelection({from, to, $from}: TextSelection): boolean {
    // Inline objects count as content; line breaks do not.
    const text = $from.doc.textBetween(from, to, '', (node) =>
        node.type.spec.isBreak ? '' : '\uFFFC',
    );
    return !text.trim();
}
