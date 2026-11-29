import {GripHorizontal} from '@gravity-ui/icons';
import {ErrorLoggerBoundary, cn, getReactRendererFromState} from '@gravity-ui/markdown-editor';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import {NodeSelection} from '@gravity-ui/markdown-editor/pm/state';
import type {EditorView, NodeView, ViewMutationRecord} from '@gravity-ui/markdown-editor/pm/view';
import {columnsItemAttrs} from '@gravity-ui/markdown-plugin-columns';
import {Icon} from '@gravity-ui/uikit';
import {createPortal} from 'react-dom';

import {i18n} from '../../../../i18n';
import {syncDomAttrs} from '../../../utils/nodeview';

import {ColumnMenu} from './components';
import {ColumnsResizer} from './resizer';

import './NodeView.scss';

const b = cn('columns-item-nodeview');

const HANDLE_ICON_SIZE = 16;
const SELECTED_CLASS = 'ProseMirror-selectednode';

type GetPos = () => number | undefined;
type RenderItem = ReturnType<ReturnType<typeof getReactRendererFromState>['createItem']>;

export class WColumnsItemNodeView implements NodeView {
    readonly dom: HTMLElement;
    readonly contentDOM: HTMLElement;
    private node: Node;
    private readonly view: EditorView;
    private readonly getPos: GetPos;
    private readonly handle: HTMLElement;
    private readonly handleIcon: HTMLElement;
    private readonly resizer: ColumnsResizer;
    private readonly renderItem: RenderItem;
    private attrs: Record<string, string> = {};
    private menuOpen = false;

    constructor(node: Node, view: EditorView, getPos: GetPos) {
        this.node = node;
        this.view = view;
        this.getPos = getPos;
        this.dom = document.createElement('div');
        this.dom.classList.add(b());
        this.handle = document.createElement('div');
        this.handle.className = b('handle');
        this.handle.contentEditable = 'false';
        this.handle.draggable = true;
        this.handle.setAttribute('role', 'button');
        this.handle.setAttribute('aria-label', i18n('column-actions'));
        this.handle.setAttribute('aria-haspopup', 'menu');
        this.handle.setAttribute('aria-expanded', 'false');
        this.handle.addEventListener('click', this.handleClick);
        this.handle.addEventListener('dragstart', this.handleDragStart);
        this.handleIcon = document.createElement('span');
        this.handleIcon.className = b('handle-icon');
        this.handle.append(this.handleIcon);
        this.resizer = new ColumnsResizer(view, getPos, this.dom);
        this.contentDOM = document.createElement('div');
        this.contentDOM.className = b('content');
        this.dom.append(this.handle, this.resizer.dom, this.contentDOM);
        this.renderAttrs();
        this.renderItem = getReactRendererFromState(view.state).createItem(
            'columns-item-view',
            () => this.renderReact(),
        );
    }

    update(node: Node) {
        if (node.type !== this.node.type) return false;
        const prev = this.node;
        this.node = node;
        if (!node.sameMarkup(prev)) this.renderAttrs();
        if (this.menuOpen) this.renderItem.rerender();
        return true;
    }

    selectNode() {
        this.dom.classList.add(SELECTED_CLASS);
    }

    deselectNode() {
        this.dom.classList.remove(SELECTED_CLASS);
        this.setMenuOpen(false);
    }

    // The editor moves the column when its handle is dragged.
    stopEvent(event: Event) {
        const {target} = event;
        const control =
            target instanceof window.Node &&
            (this.handle.contains(target) || this.resizer.dom.contains(target));
        return control && !event.type.startsWith('drag');
    }

    ignoreMutation(mutation: ViewMutationRecord) {
        return mutation.type !== 'selection' && !this.contentDOM.contains(mutation.target);
    }

    destroy() {
        this.handle.removeEventListener('click', this.handleClick);
        this.handle.removeEventListener('dragstart', this.handleDragStart);
        this.resizer.destroy();
        this.renderItem.remove();
    }

    private renderAttrs() {
        const attrs = columnsItemAttrs(this.node.attrs, this.node.attrs.width ?? 1);
        syncDomAttrs(this.dom, this.attrs, attrs);
        this.attrs = attrs;
    }

    private handleClick = () => {
        const pos = this.getPos();
        if (pos === undefined) return;
        const {state} = this.view;
        this.view.dispatch(state.tr.setSelection(NodeSelection.create(state.doc, pos)));
        this.setMenuOpen(!this.menuOpen);
    };

    private handleDragStart = (event: DragEvent) => {
        event.dataTransfer?.setDragImage(this.dom, 0, 0);
    };

    private handleMenuClose = (reason?: string) => {
        this.setMenuOpen(false);
        if (reason !== 'outside-press') this.view.focus();
    };

    private setMenuOpen(open: boolean) {
        if (this.menuOpen === open) return;
        this.menuOpen = open;
        this.handle.setAttribute('aria-expanded', String(open));
        this.renderItem.rerender();
    }

    private renderReact() {
        return (
            <ErrorLoggerBoundary>
                {createPortal(
                    <Icon data={GripHorizontal} size={HANDLE_ICON_SIZE} />,
                    this.handleIcon,
                )}
                {this.menuOpen && (
                    <ColumnMenu
                        view={this.view}
                        node={this.node}
                        getPos={this.getPos}
                        anchor={this.handleIcon}
                        toggle={this.handle}
                        onClose={this.handleMenuClose}
                    />
                )}
            </ErrorLoggerBoundary>
        );
    }
}
