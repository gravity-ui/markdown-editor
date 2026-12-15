import type {VirtualElement} from '@floating-ui/react';
import type {PopupPlacement, PopupProps} from '@gravity-ui/uikit';
import type {EditorView} from 'prosemirror-view';

import type {Logger} from 'src/common/logger';
import type {RendererItem} from 'src/common/react-renderer';
import {ErrorLoggerBoundary} from 'src/common/react-utils/ErrorBoundary';
import type {ToolbarData, ToolbarEvents} from 'src/common/toolbar';
import {EventEmitter} from 'src/common/utils/event-emitter';

import type {ActionStorage} from '../../../core';
import {getReactRendererFromState} from '../ReactRenderer';

import {TextSelectionTooltip} from './TextSelectionTooltip';

export type {ContextGroupItemData, ContextGroupData, ContextConfig} from './types';

export type TooltipViewParams = {
    /** @default 'bottom' */
    placement?: 'top' | 'bottom';
    /** @default false */
    flip?: boolean;
    onPopupOpenChange: PopupProps['onOpenChange'];
};

export class TooltipView {
    #isTooltipOpen = false;

    private readonly actions: ActionStorage;
    private readonly logger: Logger.ILogger;
    private readonly toolbarEvents = new EventEmitter<ToolbarEvents>();
    private toolbarRevision = 0;
    private toolbarData: ToolbarData<ActionStorage> = [];
    private readonly placement: PopupPlacement;
    private readonly onPopupOpenChange: PopupProps['onOpenChange'];

    private view!: EditorView;
    private visible = false;
    private anchor: PopupProps['anchorElement'] = undefined;
    private _tooltipRenderItem: RendererItem | null = null;

    constructor(actions: ActionStorage, logger: Logger.ILogger, params: TooltipViewParams) {
        this.actions = actions;
        this.logger = logger;

        const {flip, placement = 'bottom', onPopupOpenChange} = params;
        this.placement = flip ? placement : [placement];
        this.onPopupOpenChange = onPopupOpenChange;
    }

    get isTooltipOpen(): boolean {
        return this.#isTooltipOpen;
    }

    show(view: EditorView, toolbarData: ToolbarData<ActionStorage>) {
        this.view = view;
        this.toolbarData = toolbarData;
        this.#isTooltipOpen = true;
        this.visible = true;
        this.anchor ??= this.createVirtualElement(view);
        this.toolbarRevision += 1;
        this.renderPopup();
    }

    hide(view: EditorView) {
        this.view = view;

        // do not rerender popup if it is already hidden
        if (!this.#isTooltipOpen && !this.visible) return;

        this.#isTooltipOpen = false;
        this.visible = false;
        this.anchor = undefined;
        this.renderPopup();
    }

    destroy() {
        this._tooltipRenderItem?.remove();
        this._tooltipRenderItem = null;
    }

    private readonly handleFocus = () => this.view.focus();
    private readonly handleAction = (id: string) => {
        this.logger.action({source: 'context-menu', action: id});
    };

    private renderPopup() {
        this.tooltipRenderItem.rerender();
    }

    private get tooltipRenderItem() {
        if (!this._tooltipRenderItem) {
            const reactRenderer = getReactRendererFromState(this.view.state);
            this._tooltipRenderItem = reactRenderer.createItem('selection_context', () => {
                if (!this.visible) return null;
                return (
                    <ErrorLoggerBoundary>
                        <TextSelectionTooltip
                            data={this.toolbarData}
                            editor={this.actions}
                            events={this.toolbarEvents}
                            toolbarRevision={this.toolbarRevision}
                            focus={this.handleFocus}
                            onAction={this.handleAction}
                            popupPlacement={this.placement}
                            popupAnchor={this.anchor}
                            popupOnOpenChange={this.onPopupOpenChange}
                        />
                    </ErrorLoggerBoundary>
                );
            });
        }
        return this._tooltipRenderItem;
    }

    private createVirtualElement(view: EditorView): VirtualElement {
        return {
            getBoundingClientRect() {
                // These are in screen coordinates
                const start = view.coordsAtPos(view.state.selection.from);
                const end = view.coordsAtPos(view.state.selection.to);
                // Find a center-ish x position from the selection endpoints (when
                // crossing lines, end may be more to the left)
                const yCenter = Math.max((start.left + end.left) / 2, start.left + 3);

                const top = start.top;
                const left = yCenter - 1;
                const width = 2;
                const height = end.bottom - start.top;

                return {
                    top,
                    left,
                    right: left + width,
                    bottom: top + height,
                    y: top,
                    x: left,
                    height,
                    width,
                };
            },
        };
    }
}
