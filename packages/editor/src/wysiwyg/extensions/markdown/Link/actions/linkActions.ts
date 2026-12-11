import {toggleMark} from 'prosemirror-commands';
import type {MarkType} from 'prosemirror-model';
import {type EditorState, TextSelection} from 'prosemirror-state';

import type {ActionSpec, ExtensionDeps} from 'src/wysiwyg/core';
import {isMarkActive} from 'src/wysiwyg/utils/marks';
import {isDefaultOrEmptySelection} from 'src/wysiwyg/utils/selection';

import {LinkAttr} from '../LinkSpecs';
import {removeLink} from '../commands';
import {normalizeUrlFactory} from '../utils';

export type LinkActionParams = {
    href: string;
    title?: string;
    text?: string;
};

export type LinkActionMeta = {
    hasSelection: boolean;
    text(): string;
};

export function linkCommand(markType: MarkType, deps: ExtensionDeps): ActionSpec {
    const normalizeUrl = normalizeUrlFactory(deps);
    const canAddLink = (state: EditorState) =>
        isDefaultOrEmptySelection(state.selection) && toggleMark(markType)(state);
    return {
        isActive(state) {
            return Boolean(isMarkActive(state, markType));
        },
        isEnable: canAddLink,
        run(state, dispatch, view, attrs?: LinkActionParams) {
            if (!isDefaultOrEmptySelection(state.selection)) return;

            if (removeLink(state, dispatch, view)) return;
            if (!attrs || !canAddLink(state)) return;

            const {text, title} = attrs;
            const normalizeResult = normalizeUrl(attrs.href);
            if (normalizeResult) {
                if (text && state.selection.empty) {
                    dispatch(
                        state.tr.replaceSelectionWith(
                            state.schema.text(text, [
                                markType.create({
                                    [LinkAttr.Href]: normalizeResult.url,
                                    [LinkAttr.Title]: title,
                                }),
                            ]),
                            false,
                        ),
                    );
                    return;
                }

                toggleMark(markType, {
                    [LinkAttr.Href]: normalizeResult.url,
                    [LinkAttr.Title]: title,
                })(state, dispatch);
            }
        },
        meta(state): LinkActionMeta {
            const {selection} = state;

            return {
                hasSelection: !selection.empty && selection instanceof TextSelection,
                text() {
                    const fragment = selection.content().content;
                    return fragment.textBetween(0, fragment.size);
                },
            };
        },
    };
}
