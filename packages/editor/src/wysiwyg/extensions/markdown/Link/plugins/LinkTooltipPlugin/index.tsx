import type {PopupPlacement, PopupProps} from '@gravity-ui/uikit';
import size from 'es-toolkit/compat/size';
import {keydownHandler} from 'prosemirror-keymap';
import type {Node} from 'prosemirror-model';
import {
    type EditorState,
    Plugin,
    PluginKey,
    type PluginView,
    TextSelection,
} from 'prosemirror-state';
// @ts-ignore // TODO: fix cjs build
import {findChildrenByMark, findParentNode} from 'prosemirror-utils';
import {Decoration, DecorationSet, type EditorView} from 'prosemirror-view';

import type {RendererItem} from 'src/common/react-renderer';
import {ErrorLoggerBoundary} from 'src/common/react-utils/ErrorBoundary';

import type {ExtensionDeps} from '../../../../../core';
import {findMark, isMarkActive} from '../../../../../utils/marks';
import {getReactRendererFromState} from '../../../../behavior/ReactRenderer';
import {widgetDecorationPluginKey} from '../../../../behavior/WidgetDecoration/plugin-key';
import type {Meta as WidgetMeta} from '../../../../behavior/WidgetDecoration/types';
import {LinkAttr, linkType} from '../../LinkSpecs';
import {normalizeUrlFactory} from '../../utils';

import {Link} from './TooltipView';

type ClickedLink = {from: number; to: number};

const className = 'pm-link-focus-deco';
const placement: PopupPlacement = ['bottom-start', 'bottom-end', 'top-start', 'top-end'];
const clickedLinkKey = new PluginKey<ClickedLink | null>('clicked-link');
let graphemeSegmenter: Intl.Segmenter | undefined;

function getTextNode(state: EditorState) {
    if (!(state.selection instanceof TextSelection) || !state.selection.empty) return null;

    const markType = linkType(state.schema);
    // A one-character placeholder leaves the cursor at the start of a non-inclusive mark.
    const nextNode = state.selection.$from.nodeAfter;
    const nextLink = nextNode && findMark(nextNode, markType);
    // Adjacent links share a caret position at their boundary. A click identifies the
    // intended one-character link. Keyboard editing needs an explicit command.
    const clickedLink = clickedLinkKey.getState(state);
    if (
        !clickedLink &&
        !isMarkActive(state, markType) &&
        !nextLink?.attrs[LinkAttr.IsPlaceholder]
    ) {
        return null;
    }

    const parent = findParentNode(Boolean)(state.selection);

    if (!parent) {
        return null;
    }

    const contentStart = parent.pos + 1;
    const textNodes = findChildrenByMark(parent.node, markType);
    const position = clickedLink?.from ?? state.selection.from;

    const textNode = textNodes.find((n: {node: Node; pos: number}) => {
        const start = n.pos + contentStart;
        const end = start + n.node.nodeSize;
        return start <= position && end > position;
    });

    if (!textNode) return null;

    const absolutePos = textNode.pos + contentStart;

    return {
        node: textNode.node,
        from: clickedLink?.from ?? absolutePos,
        to: clickedLink?.to ?? absolutePos + textNode.node.nodeSize,
    };
}

export const linkTooltipPlugin = (deps: ExtensionDeps) => {
    let viewTooltip: SelectionTooltip | null = null;
    return new Plugin<ClickedLink | null>({
        key: clickedLinkKey,
        state: {
            init: () => null,
            apply(tr, link) {
                const clickedLink = tr.getMeta(clickedLinkKey) as ClickedLink | undefined;
                if (clickedLink) return clickedLink;
                if (!link || tr.selectionSet) return null;
                const widget: WidgetMeta | undefined = tr.getMeta(widgetDecorationPluginKey);
                if (
                    widget?.type === 'add' &&
                    'isForm' in widget.descriptor &&
                    widget.descriptor.isForm
                ) {
                    return null;
                }
                if (!tr.docChanged) return link;

                // Insertions at the edges belong outside the saved link.
                const start = tr.mapping.mapResult(link.from, 1);
                const end = tr.mapping.mapResult(link.to, -1);
                if (
                    start.deleted ||
                    end.deleted ||
                    tr.selection.from < start.pos ||
                    tr.selection.to > end.pos ||
                    !tr.before.slice(link.from, link.to).eq(tr.doc.slice(start.pos, end.pos))
                ) {
                    return null;
                }

                return {from: start.pos, to: end.pos};
            },
        },
        view(view) {
            viewTooltip = new SelectionTooltip(view, deps);
            return viewTooltip;
        },
        props: {
            handleClick(_view, pos, event) {
                return viewTooltip?.onLinkClick(pos, event) ?? false;
            },
            // ProseMirror groups nearby clicks even when the browser reports separate
            // clicks on adjacent links. Leave native double-click selection intact.
            handleDoubleClick(_view, pos, event) {
                return event.detail === 1 && (viewTooltip?.onLinkClick(pos, event) ?? false);
            },
            handleKeyDown: keydownHandler({
                Escape: () => viewTooltip?.onEscapeDown() ?? false,
            }),
            decorations(state) {
                const textNode = getTextNode(state);
                if (!textNode) return DecorationSet.empty;

                const {from, to} = textNode;
                return DecorationSet.create(state.doc, [
                    Decoration.inline(from, to, {
                        class: `pm-node-selected ${className}`,
                    }),
                ]);
            },
        },
    });
};

class SelectionTooltip implements PluginView {
    private normalizeUrl;

    private view: EditorView;
    private show: boolean;

    private textNode?: ReturnType<typeof getTextNode>;
    private textNodeRef: HTMLElement | undefined;

    private manualHidden = false;
    private currentUrl = '';

    private renderItem?: RendererItem;

    constructor(view: EditorView, deps: ExtensionDeps) {
        this.normalizeUrl = normalizeUrlFactory(deps);

        this.view = view;
        this.show = false;

        this.update(view);
    }

    update(view: EditorView) {
        if (!view.editable || !view.dom.parentNode) {
            this.textNode = undefined;
            this.hideTooltip();
            return;
        }

        const {state} = view;

        this.textNode = getTextNode(state);

        const prevRef = this.textNodeRef;
        this.textNodeRef = this.view.dom.getElementsByClassName(className)[0] as
            | HTMLElement
            | undefined;

        if (prevRef !== this.textNodeRef) {
            this.manualHidden = false;
        }

        if (this.manualHidden || !this.textNode || !this.textNodeRef) {
            this.hideTooltip();
            return;
        }

        this.showTooltip();
    }

    destroy() {
        this.show = false;
        this.renderItem?.remove();
        this.renderItem = undefined;
    }

    onLinkClick(pos: number, event: MouseEvent): boolean {
        const {view} = this;
        if (
            !view.editable ||
            event.button !== 0 ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey
        ) {
            return false;
        }

        const anchor = event.target instanceof Element && event.target.closest('a[href]');
        if (!anchor || !view.dom.contains(anchor)) return false;
        const text = anchor.textContent ?? '';
        if (!isSingleCharacter(text)) return false;

        const {state} = view;
        const from = view.posAtDOM(anchor, 0);
        const to = view.posAtDOM(anchor, anchor.childNodes.length);
        if (to - from !== text.length || pos < from || pos > to) return false;
        const node = state.doc.nodeAt(from);
        if (!node?.isText || !findMark(node, linkType(state.schema))) return false;

        // A click can place the caret on either side of a one-character link.
        this.manualHidden = false;
        view.dispatch(
            state.tr
                .setSelection(TextSelection.create(state.doc, pos))
                .setMeta('pointer', true)
                .setMeta(clickedLinkKey, {from, to} satisfies ClickedLink),
        );
        if (!view.isDestroyed && !view.hasFocus()) view.focus();
        return true;
    }

    onEscapeDown(): boolean {
        if (this.show) {
            this.removePlaceholderLink(this.textNode);
            this.manualHidden = true;
            this.hideTooltip();
            return true;
        }

        return false;
    }

    private getMarkAttrs() {
        const {textNode} = this;
        const linkMark = textNode && findMark(textNode.node, linkType(this.view.state.schema));
        return linkMark?.attrs;
    }

    private renderTooltip() {
        this.renderItem = this.renderItem ?? this.createRenderItem();
        this.renderItem.rerender();
    }

    private hideTooltip() {
        this.show = false;
        this.renderTooltip();
    }

    private showTooltip() {
        this.show = true;
        this.renderTooltip();
    }

    private onOpenChange: NonNullable<PopupProps['onOpenChange']> = (open, event, reason) => {
        if (open) return;

        if (reason === 'escape-key') {
            this.cancelPopup();
            return;
        }

        const target = (event as MouseEvent | undefined)?.target as HTMLElement | null;
        const isUndoRedoClick = Boolean(
            target?.closest('[data-toolbar-item="undo"], [data-toolbar-item="redo"]'),
        );

        if (isUndoRedoClick) {
            this.manualHidden = true;
            this.hideTooltip();
            return;
        }

        this.onOutsideClick();
    };

    private onOutsideClick = () => {
        const url = this.currentUrl.trim();

        if (!url) {
            this.removeLink();
            return;
        }

        this.changeAttrs({href: url});
        this.hideTooltip();
        this.manualHidden = true;
    };

    private cancelPopup() {
        this.removePlaceholderLink(this.textNode, {returnSelection: true});
        this.manualHidden = true;
        this.hideTooltip();
        this.view.focus();
    }

    private removePlaceholderLink(
        textNode?: ReturnType<typeof getTextNode>,
        opts?: {returnSelection?: boolean},
    ) {
        if (textNode) {
            const {view} = this;
            const {state} = view;
            const attrs = findMark(textNode.node, linkType(state.schema))?.attrs;
            if (attrs?.[LinkAttr.IsPlaceholder]) {
                const {from, to} = textNode;
                let tr = state.tr.removeMark(from, to, linkType(state.schema));
                if (opts?.returnSelection) {
                    tr = tr.setSelection(TextSelection.create(tr.doc, from, to));
                }
                view.dispatch(tr);
            }
        }
    }

    private onSubmit = ({href}: {href: string}) => {
        if (this.changeAttrs({href}) && !this.view.isDestroyed && this.view.editable) {
            this.view.focus();
        }
    };

    private changeAttrs({href}: {href: string}): boolean {
        const {view, textNode} = this;
        if (!textNode) return false;

        const normalizeResult = this.normalizeUrl(href);
        if (!normalizeResult) return false;

        const {url} = normalizeResult;
        const {from, to} = textNode;
        const mark = linkType(view.state.schema).create({
            ...this.getMarkAttrs(),
            [LinkAttr.Href]: url,
            [LinkAttr.IsPlaceholder]: false,
        });
        const tr = view.state.tr;
        tr.setSelection(TextSelection.create(tr.doc, to));
        tr.addMark(from, to, mark);
        view.dispatch(tr);
        return true;
    }

    private removeLink() {
        const {view, textNode} = this;

        if (!textNode) return;

        const {from, to} = textNode;
        const tr = view.state.tr.removeMark(from, to, linkType(view.state.schema));

        view.dispatch(tr);

        this.manualHidden = true;
        this.hideTooltip();
        view.focus();
    }

    private onUrlChange = (url: string) => {
        this.currentUrl = url;
    };

    private onOpenInNewTab() {
        this.view.focus();
    }

    private createRenderItem() {
        return getReactRendererFromState(this.view.state).createItem('link-tooltip', () => (
            <ErrorLoggerBoundary>
                <SelectionTooltipView
                    show={this.show}
                    domElem={this.textNodeRef as HTMLElement}
                    onCancel={this.cancelPopup.bind(this)}
                    attrs={this.getMarkAttrs()}
                    onChange={this.onSubmit}
                    onRemove={this.removeLink.bind(this)}
                    onOpenChange={this.onOpenChange}
                    onUrlChange={this.onUrlChange}
                    onOpenInNewTab={this.onOpenInNewTab.bind(this)}
                />
            </ErrorLoggerBoundary>
        ));
    }
}
type SelectionTooltipViewBaseProps<T = boolean> = T extends false
    ? {
          show: T;
      }
    : {
          show: T;
          domElem: HTMLElement;
          onCancel: () => void;
          onChange: (opts: {href: string}) => void;
          onRemove: () => void;
          onUrlChange: (url: string) => void;
          onOpenInNewTab: () => void;
          attrs?: {[LinkAttr.Href]?: string; [LinkAttr.IsPlaceholder]?: boolean};
          onOpenChange: NonNullable<PopupProps['onOpenChange']>;
      };

type SelectionTooltipViewProps = SelectionTooltipViewBaseProps;

const SelectionTooltipView: React.FC<SelectionTooltipViewProps> = (props) => {
    const {show} = props;

    if (!show) return null;

    const {
        domElem,
        onChange,
        onCancel,
        onRemove,
        onOpenChange,
        onUrlChange,
        onOpenInNewTab,
        attrs = {},
    } = props;
    const href = attrs[LinkAttr.Href];
    const autoFocus = Boolean(attrs[LinkAttr.IsPlaceholder]);

    return (
        <Link
            key={href}
            href={href ?? ''}
            anchorElement={domElem}
            placement={placement}
            onOpenChange={onOpenChange}
            onChange={onChange}
            onCancel={onCancel}
            onRemove={onRemove}
            onUrlChange={onUrlChange}
            autoFocus={autoFocus}
            onOpenInNewTab={onOpenInNewTab}
        />
    );
};

function isSingleCharacter(text: string): boolean {
    if (typeof Intl.Segmenter !== 'function') return size(text) === 1;

    graphemeSegmenter ??= new Intl.Segmenter(undefined, {granularity: 'grapheme'});
    return graphemeSegmenter.segment(text).containing(0)?.segment === text;
}
