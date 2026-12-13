import type {PopupPlacement, PopupProps} from '@gravity-ui/uikit';
import type {Mark, MarkType, Node, NodeType} from 'prosemirror-model';
import {NodeSelection, type PluginView, TextSelection} from 'prosemirror-state';
// @ts-ignore // TODO: fix cjs build
import {findDomRefAtPos, findParentNodeOfType, findSelectedNodeOfType} from 'prosemirror-utils';
import type {EditorView} from 'prosemirror-view';

import type {RendererItem} from 'src/common/react-renderer';
import {ErrorLoggerBoundary} from 'src/common/react-utils/ErrorBoundary';
import {cn} from 'src/common/utils/classname';

import {getReactRendererFromState} from '../../../extensions/behavior/ReactRenderer';

import {EditorPopup} from './EditorPopup';

import './index.scss';

export type BaseTooltipNode = {
    pos: number;
    node: Node;
    dom: HTMLElement | null;
};

export type TooltipContentCb = (
    view: EditorView,
    node: BaseTooltipNode,
    onChange?: (attrs: Record<string, string>) => void,
    forceEdit?: boolean,
    onOutsideClick?: () => void,
    rerender?: () => void,
) => React.ReactElement | null;

export interface BaseTooltipPluginOptions {
    idPrefix: string;
    content?: TooltipContentCb;
    nodeType: NodeType | MarkType;
    popupPlacement?: PopupPlacement;
    disableHideOnEscapeKeyDown?: boolean;
}

export const BaseTooltipCn = cn('base-tooltip');
export const defaultPlacement: PopupPlacement = [
    'bottom-start',
    'top-start',
    'bottom-end',
    'top-end',
];
const b = BaseTooltipCn;
export const baseTooltipContentCn = cn('base-tooltip-content');

export type TooltipOnChangeCallback = (
    attrs: Record<string, string>,
    options?: {setFocus?: boolean; setSelection?: boolean; hideTooltip?: boolean; marks?: Mark[]},
) => void;

export type TooltipContentProps = {
    node: BaseTooltipNode;
    view: EditorView;
    onChange?: TooltipOnChangeCallback;
    toggleEdit?: () => void;
};

export class BaseTooltipPluginView implements PluginView {
    protected view: EditorView;
    protected currentNode: BaseTooltipNode | null = null;
    protected readonly content?: TooltipContentCb;
    protected readonly nodeType: NodeType | MarkType;
    protected readonly popupPlacement?: PopupPlacement;
    protected manualHidden = false;
    protected destroyed = false;

    protected readonly disableHideOnEscapeKeyDown?: boolean;

    protected focusTrackingRafId: number | null = null;

    private readonly idPrefix: string;
    private renderItem?: RendererItem;
    private selectionUpdate: object | null = null;
    private popupAnchor: HTMLElement | null = null;
    private popupAnchorOnMouseDown?: HTMLElement | null;

    constructor(view: EditorView, options: BaseTooltipPluginOptions) {
        this.view = view;
        this.idPrefix = options.idPrefix;
        this.content = options.content;
        this.nodeType = options.nodeType;
        this.popupPlacement = options.popupPlacement;
        this.disableHideOnEscapeKeyDown = options.disableHideOnEscapeKeyDown;
        if (this.content) {
            view.dom.addEventListener('mousedown', this.rememberPopupAnchor, true);
            view.dom.addEventListener('click', this.normalizeSelectionAfterClick);
        }
    }

    update(view: EditorView) {
        this.view = view;

        this.updateTooltipView();
    }

    destroy() {
        this.destroyed = true;
        this.view.dom.removeEventListener('mousedown', this.rememberPopupAnchor, true);
        this.view.dom.removeEventListener('click', this.normalizeSelectionAfterClick);
        this.selectionUpdate = null;
        this.stopTrackingViewFocus();
        this.renderItem?.remove();
        this.renderItem = undefined;
    }

    onEscapeDown = (): boolean => {
        if (this.disableHideOnEscapeKeyDown) return false;
        if (this.currentNode && !this.manualHidden) {
            this.hidePopupManual();
            return true;
        }
        return false;
    };

    protected setCurrentNode(node: NodeType) {
        const view = this.view;
        const domAtPos = view.domAtPos.bind(view);

        const {selection} = view.state;
        const {$from, $to} = selection;

        const parent =
            findSelectedNodeOfType(node)(selection) || findParentNodeOfType(node)(selection);

        if (!parent || !$from.node(parent.depth).eq($to.node(parent.depth))) {
            this.currentNode = null;
            this.manualHidden = false;
            this.stopTrackingViewFocus();
            return;
        }

        if (
            !this.currentNode ||
            !this.currentNode.node.eq(parent.node) ||
            this.currentNode.pos !== parent.pos
        ) {
            this.manualHidden = false;
            this.stopTrackingViewFocus();
        }

        const {pos, node: parentNode} = parent;
        const dom = findDomRefAtPos(pos, domAtPos) as HTMLElement;

        this.currentNode = {
            pos,
            node: parentNode,
            dom,
        };
    }

    protected changeAttrsCb: TooltipOnChangeCallback = (attrs, options) => {
        if (this.currentNode) {
            let tr = this.view.state.tr.setNodeMarkup(
                this.currentNode.pos,
                undefined,
                {
                    ...this.currentNode.node.attrs,
                    ...attrs,
                },
                options?.marks || [],
            );

            if (options?.setSelection) {
                tr = tr.setSelection(NodeSelection.create(tr.doc, this.currentNode.pos));
            }

            this.view.dispatch(tr);

            if (options?.setFocus) {
                this.view.focus();
            }

            if (options?.hideTooltip) {
                this.hidePopupManual();
            }
        }
    };

    protected updateTooltipView() {
        const oldNode = this.currentNode;
        this.setCurrentNode(this.view.state.schema.nodes[this.nodeType.name]);

        // Do not rerender if we have the same node in selection
        if (
            oldNode &&
            this.currentNode?.node.eq(oldNode.node) &&
            this.currentNode.pos === oldNode.pos &&
            this.currentNode.dom === oldNode.dom
        )
            return;

        this.render();
    }

    protected render() {
        if (this.destroyed) return;
        const anchor = this.content && !this.manualHidden ? (this.currentNode?.dom ?? null) : null;
        if (anchor !== this.popupAnchor) {
            this.popupAnchor = anchor;
            this.scheduleTextSelection();
        }
        this.renderItem = this.renderItem ?? this.createRenderItem();
        this.renderItem.rerender();
    }

    protected onOutsideClick = () => {
        this.hidePopupManual();
    };

    protected popupOpenChangeHandler: PopupProps['onOpenChange'] = (open, _event, reason) => {
        if (open) return;
        if (this.disableHideOnEscapeKeyDown && reason === 'escape-key') return;

        this.hidePopupManual();

        requestAnimationFrame(() => {
            if (this.destroyed || this.view.hasFocus()) return;
            this.startTrackingViewFocus();
        });
    };

    protected startTrackingViewFocus() {
        this.focusTrackingRafId = requestAnimationFrame(() => {
            if (this.destroyed) return;
            if (this.view.hasFocus()) {
                this.focusTrackingRafId = null;
                this.manualHidden = false;
                this.render();
                return;
            }
            this.startTrackingViewFocus();
        });
    }

    protected stopTrackingViewFocus() {
        if (this.focusTrackingRafId !== null) {
            cancelAnimationFrame(this.focusTrackingRafId);
            this.focusTrackingRafId = null;
        }
    }

    protected hidePopupManual() {
        this.selectionUpdate = null;
        this.manualHidden = true;
        this.render();
    }

    protected renderContent(currentNode: BaseTooltipNode): React.ReactNode {
        if (!this.content) return null;
        return (
            <EditorPopup
                editorElement={this.view.dom}
                anchorElement={currentNode.dom}
                placement={this.popupPlacement || defaultPlacement}
                onOpenChange={this.popupOpenChangeHandler}
            >
                <div className={b()}>
                    {this.content(
                        this.view,
                        currentNode,
                        this.changeAttrsCb,
                        undefined,
                        undefined,
                        this.rerenderCb,
                    )}
                </div>
            </EditorPopup>
        );
    }

    protected createRenderItem() {
        return getReactRendererFromState(this.view.state)!.createItem(this.idPrefix, () =>
            this.currentNode && !this.manualHidden ? (
                <ErrorLoggerBoundary>{this.renderContent(this.currentNode)}</ErrorLoggerBoundary>
            ) : null,
        );
    }

    private rememberPopupAnchor = (event: MouseEvent) => {
        this.popupAnchorOnMouseDown = event.button === 0 ? this.popupAnchor : undefined;
    };

    private normalizeSelectionAfterClick = (event: MouseEvent) => {
        const anchor = this.popupAnchorOnMouseDown;
        this.popupAnchorOnMouseDown = undefined;
        // The mouse press can open the popup before the click selects the block.
        if (event.detail > 0 && anchor !== undefined && anchor !== this.popupAnchor) {
            this.scheduleTextSelection();
        }
    };

    private scheduleTextSelection() {
        this.selectionUpdate = null;
        const view = this.view;
        const {doc, selection} = view.state;
        const anchor = this.currentNode?.dom;
        if (
            this.destroyed ||
            this.manualHidden ||
            !this.content ||
            !anchor ||
            !view.hasFocus() ||
            !(selection instanceof NodeSelection) ||
            selection.node.isAtom ||
            view.nodeDOM(selection.from) !== anchor
        )
            return;

        const update = {};
        this.selectionUpdate = update;
        // Wait until all plugin views finish updating, including synchronous legacy React roots.
        queueMicrotask(() => {
            if (this.selectionUpdate !== update) return;
            this.selectionUpdate = null;
            if (
                this.destroyed ||
                view.isDestroyed ||
                this.view !== view ||
                this.manualHidden ||
                !view.hasFocus() ||
                view.state.doc !== doc ||
                !view.state.selection.eq(selection) ||
                this.currentNode?.dom !== anchor ||
                view.nodeDOM(selection.from) !== anchor
            )
                return;

            // Preserve the existing text selection when a block toolbar opens, without DOM mutations.
            view.dispatch(
                view.state.tr.setSelection(
                    TextSelection.between(
                        doc.resolve(selection.from + 1),
                        doc.resolve(selection.to - 1),
                    ),
                ),
            );
        });
    }

    private rerenderCb = () => {
        this.render();
    };
}
