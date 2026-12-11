import type React from 'react';

import {pType} from '@gravity-ui/markdown-editor/_/extensions/base/BaseSchema/BaseSchemaSpecs/index.js';
import {ReactWidgetDescriptor} from '@gravity-ui/markdown-editor/_/extensions/behavior/WidgetDecoration/ReactWidgetDescriptor.js';
import {removeDecoration} from '@gravity-ui/markdown-editor/_/extensions/behavior/WidgetDecoration/actions.js';
import {
    LinkPlaceholderWidget,
    type LinkPlaceholderWidgetProps,
} from '@gravity-ui/markdown-editor/_/extensions/markdown/Link/PlaceholderWidget/widget.js';
import {normalizeUrlFactory} from '@gravity-ui/markdown-editor/_/extensions/markdown/Link/utils.js';
import {get$Cursor} from '@gravity-ui/markdown-editor/_/utils/selection.js';
import type {ExtensionDeps} from '@gravity-ui/markdown-editor/core';
import {Fragment} from '@gravity-ui/markdown-editor/pm/model.js';
import {Selection, type Transaction} from '@gravity-ui/markdown-editor/pm/state.js';
import {findParentNodeOfTypeClosestToPos} from '@gravity-ui/markdown-editor/pm/utils.js';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view.js';

import {QuoteLinkAttr, quoteLinkType} from '../QuoteLinkSpecs/const';

export class QuoteLinkWidgetDescriptor extends ReactWidgetDescriptor {
    #domElem;
    #view?: EditorView;
    #getPos?: () => number;

    private normalizeUrl;

    constructor(initPos: number, deps: ExtensionDeps) {
        super(initPos, 'quoteLink');
        this.#domElem = document.createElement('span');
        this.normalizeUrl = normalizeUrlFactory(deps);
    }

    getDomElem(): HTMLElement {
        return this.#domElem;
    }

    renderReactElement(view: EditorView, getPos: () => number): React.ReactElement {
        this.#view = view;
        this.#getPos = getPos;
        return <LinkPlaceholderWidget onCancel={this.onCancel} onSubmit={this.onSubmit} />;
    }

    onCancel: LinkPlaceholderWidgetProps['onCancel'] = () => {
        if (!this.#view) return;

        this.#view.dispatch(removeDecoration(this.#view.state.tr, this.id));
        this.#view.focus();
    };

    onSubmit: LinkPlaceholderWidgetProps['onSubmit'] = (params) => {
        const normalizeResult = this.normalizeUrl(params.url);
        if (!normalizeResult || !this.#view || !this.#getPos) return;

        const {tr, schema} = this.#view.state;

        const {url} = normalizeResult;
        const text = params.text.trim() || normalizeResult.text;

        const from = this.#getPos();
        const $pos =
            from === 1 && !get$Cursor(tr.selection) ? tr.doc.resolve(from) : tr.selection.$from;
        const currentNodeWithPos = findParentNodeOfTypeClosestToPos($pos, quoteLinkType(schema));

        if (currentNodeWithPos) {
            const {node, pos} = currentNodeWithPos;
            let content = node.content;
            const paragraph = pType(schema);
            if (
                node.childCount === 1 &&
                node.firstChild?.type === paragraph &&
                node.firstChild?.content.size === 0 &&
                text
            ) {
                content = Fragment.from(paragraph.create(null, schema.text(text)));
            }

            tr.replaceWith(
                pos,
                pos + node.nodeSize,
                node.type.create(
                    {
                        [QuoteLinkAttr.Cite]: url,
                        [QuoteLinkAttr.DataContent]: text,
                    },
                    content,
                ),
            );

            tr.setSelection(Selection.near(tr.doc.resolve(pos + 1 + content.size), -1));
        }

        this.#view.dispatch(tr);
    };
}

export const addPlaceholder = (tr: Transaction, deps: ExtensionDeps) => {
    const isAllSelected = tr.selection.from === 0 && !get$Cursor(tr.selection);
    return new QuoteLinkWidgetDescriptor(tr.selection.from + (isAllSelected ? 1 : 0), deps).applyTo(
        tr,
    );
};
