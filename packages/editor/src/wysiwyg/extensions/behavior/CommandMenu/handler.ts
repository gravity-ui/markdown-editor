import type {EditorState} from 'prosemirror-state';
import type {EditorView} from 'prosemirror-view';

import type {Logger} from 'src/common/logger';
import type {RendererItem} from 'src/common/react-renderer';
import {ArrayCarousel} from 'src/common/utils/carousel';

import type {ActionStorage} from '../../../core';
import {AutocompletePopupCloser} from '../../../utils/autocomplete-popup';
import {
    type AutocompleteAction,
    AutocompleteActionKind,
    type AutocompleteHandler,
    closeAutocomplete,
    getAutocompleteState,
} from '../Autocomplete';
import {contextualToolbarsKey} from '../ContextualToolbars';
import {getReactRendererFromState} from '../ReactRenderer';

import {render} from './component';
import type {CommandAction, Config} from './types';
import {findDecoElem} from './utils';

declare module 'prosemirror-model' {
    interface NodeSpec {
        commandMenu?: boolean;
    }
}

export type CommandHandlerParams = {
    logger: Logger.ILogger;
    actions: Config;
    storage: ActionStorage;
    nodesIgnoreList?: readonly string[];
};

export class CommandHandler implements AutocompleteHandler {
    readonly #logger: Logger.ILogger;
    readonly #actions: readonly CommandAction[];
    readonly #actionStorage: ActionStorage;
    readonly #nodesIgnoreList: readonly string[];
    #enabledActions: CommandAction[] = [];
    #selection?: {id: string; index: number};

    #view?: EditorView;
    #anchor: Element | null = null;
    #filterText = '';
    #popupCloser?: AutocompletePopupCloser;

    #menuRenderItem?: RendererItem;

    constructor({logger, actions, storage, nodesIgnoreList = []}: CommandHandlerParams) {
        this.#logger = logger;
        this.#actions = actions;
        this.#actionStorage = storage;
        this.#nodesIgnoreList = nodesIgnoreList;
    }

    onOpen(action: AutocompleteAction): boolean {
        this.#view = action.view;
        const anchor = findDecoElem(action.view.dom);
        if (!anchor || this.shouldIgnore(action) || !this.actions.length) {
            this.closeAutocomplete(action.view);
            return true;
        }

        this.#popupCloser = new AutocompletePopupCloser(action.view);
        this.updateActions();
        this.render(action.view, anchor);

        return true;
    }

    onFilter(action: AutocompleteAction): boolean {
        if (this.shouldIgnore(action) || action.filter?.endsWith('  ')) {
            this.closeAutocomplete(action.view);
            return true;
        }

        this.#view = action.view;

        this.#filterText = action.filter?.trim().toLowerCase() ?? '';
        const needToClose = this.updateActions();
        this.render(action.view);

        if (needToClose) {
            this.closeAutocomplete(action.view);
        }

        return true;
    }

    onArrow(action: AutocompleteAction): boolean {
        if (this.shouldIgnore(action)) {
            closeAutocomplete(action.view);
            return true;
        }

        this.#view = action.view;

        if (!this.#menuRenderItem) return false;
        const actions = this.getMenuActions();

        switch (action.kind) {
            case AutocompleteActionKind.up: {
                actions.prev();
                break;
            }
            case AutocompleteActionKind.down: {
                actions.next();
                break;
            }
            default:
                return false;
        }

        this.setSelection(actions.currentItem?.id, actions.currentIndex);
        this.render(action.view);

        return true;
    }

    onEnter(action: AutocompleteAction): boolean {
        if (this.shouldIgnore(action)) {
            closeAutocomplete(action.view);
            return true;
        }

        this.#view = action.view;

        this.select(this.getMenuActions().currentItem);

        return true;
    }

    onClose(): boolean {
        this.clear();

        return true;
    }

    onDestroy(): void {
        this.clear();
    }

    update(view: EditorView, prevState: EditorState): void {
        if (
            this.#view &&
            contextualToolbarsKey.getState(view.state)?.slash !==
                contextualToolbarsKey.getState(prevState)?.slash
        ) {
            this.#view = view;
            this.refreshAfterPresetChange(view);
        }
    }

    private get actions(): readonly CommandAction[] {
        return (
            (this.#view && contextualToolbarsKey.getState(this.#view.state)?.slash) ?? this.#actions
        );
    }

    private closeAutocomplete(view: EditorView) {
        setTimeout(() => {
            if (!view.isDestroyed) closeAutocomplete(view);
        });
    }

    private shouldIgnore(action: AutocompleteAction): boolean {
        const parentType = action.view.state.doc.resolve(action.range.from).parent.type;
        return (
            parentType.spec.commandMenu === false || this.#nodesIgnoreList.includes(parentType.name)
        );
    }

    private onItemClick = ({id}: CommandAction) => {
        this.select(this.getMenuActions().array.find((action) => action.id === id));
    };

    private select(action: CommandAction | undefined) {
        if (!this.#view || !action) return;

        const view = this.#view;
        const autocompleteState = getAutocompleteState(view.state);
        if (!autocompleteState?.active) return;
        const {range} = autocompleteState;

        view.dispatch(view.state.tr.deleteRange(range.from, range.to).scrollIntoView());
        action.exec(this.#actionStorage);
        view.focus();

        this.#logger.action({source: 'command-menu', action: action.id});
    }

    private updateActions(): boolean {
        this.#enabledActions = this.actions.filter((action) =>
            action.isEnable(this.#actionStorage),
        );
        const actions = this.getMenuActions();
        this.setSelection(actions.currentItem?.id, actions.currentIndex);
        return !actions.array.length && needToHide(this.#enabledActions, this.#filterText);
    }

    private getMenuActions = () => {
        const items = this.#filterText
            ? filterActions(this.#enabledActions, this.#filterText)
            : this.#enabledActions;
        const actions = new ArrayCarousel(items);
        if (this.#selection) {
            const {id, index} = this.#selection;
            const selectedIndex =
                items[index]?.id === id ? index : items.findIndex((item) => item.id === id);
            if (selectedIndex >= 0) actions.currentIndex = selectedIndex;
        }
        return actions;
    };

    private refreshAfterPresetChange(view: EditorView) {
        const needToClose = this.updateActions();
        if (!this.actions.length || needToClose) {
            this.#menuRenderItem?.remove();
            this.#menuRenderItem = undefined;
            this.closeAutocomplete(view);
        } else {
            this.render(view);
        }
    }

    private render(view: EditorView, anchor = findDecoElem(view.dom)) {
        this.#anchor = anchor;
        this.#menuRenderItem ??= this.createMenuRenderItem(view);
        this.#menuRenderItem.rerender();
    }

    private setSelection = (id: string | undefined, index: number) => {
        this.#selection = id === undefined ? undefined : {id, index};
    };

    private clear() {
        this.#view = undefined;
        this.#anchor = null;
        this.#filterText = '';
        this.#enabledActions = [];
        this.#selection = undefined;
        this.#popupCloser?.cancelTimer();
        this.#popupCloser = undefined;
        this.#menuRenderItem?.remove();
        this.#menuRenderItem = undefined;
    }

    private createMenuRenderItem(view: EditorView): RendererItem {
        return getReactRendererFromState(view.state).createItem('command_menu', () =>
            render({
                anchorElement: this.#anchor,
                getActions: this.getMenuActions,
                onSelectionChange: this.setSelection,
                onItemClick: this.onItemClick,
                onOpenChange: this.#popupCloser?.popupOpenChangeHandler,
            }),
        );
    }
}

export function filterActions(actions: readonly CommandAction[], text: string): CommandAction[] {
    const lowerText = text.toLowerCase();
    return actions.filter((action) => matches(action, lowerText));
}

function matches(action: CommandAction, text: string): boolean {
    if (action.id.toLowerCase().includes(text)) return true;
    if (action.aliases?.some((alias) => alias.toLowerCase().includes(text))) return true;
    const title = typeof action.title === 'function' ? action.title() : action.title;
    return title.toLowerCase().includes(text);
}

const CHARS_TO_HIDE = 4;
function needToHide(actions: readonly CommandAction[], text: string): boolean {
    if (text.length < CHARS_TO_HIDE) return false;

    // If the shortest prefix has no matches, longer ones have none either.
    const prefix = text.slice(0, text.length - CHARS_TO_HIDE + 1);
    return !actions.some((action) => matches(action, prefix));
}
