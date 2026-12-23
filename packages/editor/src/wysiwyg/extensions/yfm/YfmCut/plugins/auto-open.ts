import throttle from 'es-toolkit/compat/throttle';

import type {ResolvedPos} from '#pm/model';
import {Plugin, PluginKey, type PluginView} from '#pm/state';
import {findDomRefAtPos} from '#pm/utils';
import type {EditorView} from '#pm/view';
import {isTextSelection} from 'src/wysiwyg/utils/selection';

import {YfmCutClassName, cutContentType, cutType} from '../const';

const key = new PluginKey('yfm-cut-auto-open');

export const cutAutoOpenPlugin = () => {
    return new Plugin({
        key,
        view(view) {
            update(view);
            const dragHandler = new CutAutoOpenOnDragOver(view);
            return {
                update: (view) => update(view),
                destroy: () => dragHandler.destroy(),
            };
        },
    });
};

function update(view: EditorView) {
    const sel = view.state.selection;
    const domAtPos = view.domAtPos.bind(view);
    if (isTextSelection(sel)) {
        if (sel.$cursor) {
            openParentYfmCuts(sel.$cursor, domAtPos);
        } else {
            openParentYfmCuts(sel.$head, domAtPos);
            openParentYfmCuts(sel.$anchor, domAtPos);
        }
    }
}

function openParentYfmCuts($pos: ResolvedPos, domAtPos: EditorView['domAtPos']): void {
    let {depth} = $pos;
    const {schema} = $pos.parent.type;
    while (depth > 0) {
        if ($pos.node(depth).type === cutContentType(schema)) {
            if ($pos.node(depth - 1).type === cutType(schema)) {
                const {node: cutDomNode} = domAtPos($pos.start(depth - 1), 0);
                (cutDomNode as Element).classList.add(YfmCutClassName.Open);
                depth--;
            }
        }
        depth--;
    }
}

class CutAutoOpenOnDragOver implements PluginView {
    private static readonly YFM_CUT_SELECTOR =
        `.${YfmCutClassName.Cut}:not(.${YfmCutClassName.Open})` as const;
    private static readonly OPEN_TIMEOUT = 500; //ms
    private static readonly THROTTLE_WAIT = 50; //ms

    private _cutElem: HTMLElement | null = null;
    private _editorView: EditorView;
    private _timeout: ReturnType<typeof setTimeout> | null = null;
    private _coords: {left: number; top: number} | null = null;
    private readonly _throttledUpdate;

    constructor(view: EditorView) {
        this._editorView = view;
        this._throttledUpdate = throttle(
            this._update.bind(this),
            CutAutoOpenOnDragOver.THROTTLE_WAIT,
        );
        document.addEventListener('mousemove', this._docListener);
        document.addEventListener('dragover', this._docListener);
    }

    destroy(): void {
        this._clear();
        this._throttledUpdate.cancel();
        document.removeEventListener('mousemove', this._docListener);
        document.removeEventListener('dragover', this._docListener);
    }

    private readonly _docListener = (event: MouseEvent) => {
        this._coords = {left: event.clientX, top: event.clientY};
        this._throttledUpdate();
    };

    private _update() {
        if (!this._editorView.dragging) return;
        const cutElem = this._findCutElem();
        if (cutElem === this._cutElem) return;
        this._clear();
        if (cutElem) this._setCutElem(cutElem);
    }

    private _findCutElem(): HTMLElement | null {
        const view = this._editorView;
        const pos = this._coords && view.posAtCoords(this._coords);
        if (!pos) return null;
        const elem = findDomRefAtPos(pos.pos, view.domAtPos.bind(view)) as HTMLElement;
        return elem.closest<HTMLElement>(CutAutoOpenOnDragOver.YFM_CUT_SELECTOR);
    }

    private _clear() {
        if (this._timeout !== null) clearTimeout(this._timeout);
        this._timeout = null;
        this._cutElem = null;
    }

    private _setCutElem(elem: HTMLElement) {
        this._cutElem = elem;
        this._timeout = setTimeout(this._openCut.bind(this), CutAutoOpenOnDragOver.OPEN_TIMEOUT);
    }

    private _openCut() {
        const cutElem = this._cutElem;
        this._clear();
        if (this._editorView.dragging && cutElem && this._findCutElem() === cutElem) {
            cutElem.classList.add(YfmCutClassName.Open);
        }
    }
}
