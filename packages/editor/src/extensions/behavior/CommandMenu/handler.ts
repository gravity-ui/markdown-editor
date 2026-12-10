import type {NodeSpec, ResolvedPos} from 'prosemirror-model';
import type {EditorState} from 'prosemirror-state';
import type {EditorView} from 'prosemirror-view';

import type {ActionStorage} from '../../../core';
import {isFunction} from '../../../lodash';
import {type Logger2, globalLogger} from '../../../logger';
import type {RendererItem} from '../../../modules/react-renderer';
import {AutocompletePopupCloser} from '../../../utils/autocomplete-popup';
import {ArrayCarousel} from '../../../utils/carousel';
import {
    type AutocompleteAction,
    AutocompleteActionKind,
    type AutocompleteHandler,
    closeAutocomplete,
    getAutocompleteState,
} from '../Autocomplete';
import {contextualToolbarsKey} from '../ContextualToolbars';
import {getReactRendererFromState} from '../ReactRenderer';

import {type CommandMenuComponentProps, render} from './component';
import type {CommandAction, Config} from './types';
import {findDecoElem} from './utils';

declare module 'prosemirror-model' {
    interface NodeSpec {
        /**
         * `false` keeps the command menu closed, a list of action ids limits its items.
         * The closest node around the cursor that sets it applies.
         */
        commandMenu?: boolean | readonly string[];
    }
}

export type CommandHandlerParams = {
    logger: Logger2.ILogger;
    actions: Config;
    storage: ActionStorage;
    nodesIgnoreList?: readonly string[];
};

export class CommandHandler implements AutocompleteHandler {
    readonly #logger: Logger2.ILogger;
    readonly #actions: readonly CommandAction[];
    readonly #actionStorage: ActionStorage;
    readonly #nodesIgnoreList: readonly string[];
    #filteredActionsCarousel?: ArrayCarousel<CommandAction>;

    #view?: EditorView;
    #anchor: Element | null = null;
    #filterText?: string;
    #popupCloser?: AutocompletePopupCloser;

    #menuProps?: CommandMenuComponentProps;
    #menuRenderItem?: RendererItem;

    constructor({logger, actions, storage, nodesIgnoreList = []}: CommandHandlerParams) {
        this.#logger = logger;
        this.#actions = actions;
        this.#actionStorage = storage;
        this.#nodesIgnoreList = nodesIgnoreList;
    }

    onOpen(action: AutocompleteAction): boolean {
        this.updateState(action);
        this.findAnchor();
        if (!this.#anchor || this.shouldIgnore(action) || !this.actions.length) {
            this.closeAutocomplete(action.view);
            return true;
        }

        this.#popupCloser = new AutocompletePopupCloser(action.view);
        this.filterActions();
        this.render();

        return true;
    }

    onFilter(action: AutocompleteAction): boolean {
        if (this.shouldIgnore(action) || action.filter?.endsWith('  ')) {
            this.closeAutocomplete(action.view);
            return true;
        }

        this.updateState(action);

        this.#filterText = action.filter?.trim().toLowerCase();
        const needToClose = this.filterActions();
        this.render();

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

        this.updateState(action);

        if (!this.#filteredActionsCarousel) return false;

        switch (action.kind) {
            case AutocompleteActionKind.up: {
                this.#filteredActionsCarousel.prev();
                break;
            }
            case AutocompleteActionKind.down: {
                this.#filteredActionsCarousel.next();
                break;
            }
            default:
                return false;
        }

        this.render();

        return true;
    }

    onEnter(action: AutocompleteAction): boolean {
        if (this.shouldIgnore(action)) {
            closeAutocomplete(action.view);
            return true;
        }

        this.updateState(action);

        this.select();

        return true;
    }

    onClose(action: AutocompleteAction): boolean {
        this.updateState(action);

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
            const needToClose = this.filterActions();
            if (!this.actions.length || needToClose) {
                this.#menuRenderItem?.remove();
                this.#menuRenderItem = undefined;
                this.closeAutocomplete(view);
            } else {
                this.render();
            }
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
        const $pos = action.view.state.doc.resolve(action.range.from);
        return (
            getCommandMenu($pos) === false || this.#nodesIgnoreList.includes($pos.parent.type.name)
        );
    }

    private select() {
        if (!this.#view) return;

        const action = this.#filteredActionsCarousel?.currentItem;
        if (!action) return;

        const autocompleteState = getAutocompleteState(this.#view.state);
        if (!autocompleteState || !autocompleteState.active) return;

        const view = this.#view;
        const {range} = autocompleteState;

        view.dispatch(view.state.tr.deleteRange(range.from, range.to).scrollIntoView());
        action.exec(this.#actionStorage);
        view.focus();

        globalLogger.action({mode: 'wysiwyg', source: 'command-menu', action: action.id});
        this.#logger.action({source: 'command-menu', action: action.id});
    }

    private filterActions(): boolean {
        const currentItem = this.#filteredActionsCarousel?.currentItem;
        const inputText = this.#filterText;

        const allowed = this.#view && getCommandMenu(this.#view.state.selection.$from);
        const enabledActions = this.actions.filter(
            (action) =>
                (!Array.isArray(allowed) || allowed.includes(action.id)) &&
                action.isEnable(this.#actionStorage),
        );

        let filteredActions = enabledActions;
        let needToClose = false;

        if (inputText) {
            filteredActions = filterActions(enabledActions, inputText);
            needToClose = !filteredActions.length && needToHide(enabledActions, inputText);
        }

        this.#filteredActionsCarousel = new ArrayCarousel(filteredActions);

        if (currentItem) {
            const newIndex = this.#filteredActionsCarousel.array.findIndex(
                (item) => item.id === currentItem.id,
            );
            if (newIndex !== -1) {
                this.#filteredActionsCarousel.currentIndex = newIndex;
            }
        }

        return needToClose;
    }

    private render() {
        this.findAnchor();
        const viewItems = this.#filteredActionsCarousel?.array ?? [];
        this.#menuProps = {
            anchorElement: this.#anchor,
            currentIndex: this.#filteredActionsCarousel?.currentIndex,
            items: viewItems,
            onItemClick: this.onItemClick,
            onOpenChange: this.#popupCloser?.popupOpenChangeHandler,
        };
        this.#menuRenderItem = this.#menuRenderItem ?? this.createMenuRenderItem();
        this.#menuRenderItem.rerender();
    }

    private onItemClick = (index: number) => {
        if (this.#filteredActionsCarousel) {
            this.#filteredActionsCarousel.currentIndex = index;
            this.select();
        }
        this.#view?.focus();
    };

    private updateState({view}: AutocompleteAction) {
        this.#view = view;
    }

    private clear() {
        this.#view = undefined;
        this.#anchor = null;
        this.#filterText = undefined;
        this.#filteredActionsCarousel = undefined;
        this.#popupCloser?.cancelTimer();
        this.#popupCloser = undefined;
        this.#menuProps = undefined;
        this.#menuRenderItem?.remove();
        this.#menuRenderItem = undefined;
    }

    private createMenuRenderItem(): RendererItem {
        return getReactRendererFromState(this.#view!.state).createItem('command_menu', () =>
            this.#menuProps ? render(this.#menuProps) : null,
        );
    }

    private findAnchor() {
        this.#anchor = findDecoElem(this.#view?.dom);
    }
}

export function filterActions(actions: readonly CommandAction[], text: string): CommandAction[] {
    return actions.filter((action) => {
        const lowerText = text.toLowerCase();
        const matchesId = action.id.toLowerCase().includes(lowerText);
        const matchesTitle = (isFunction(action.title) ? action.title() : action.title)
            .toLowerCase()
            .includes(lowerText);
        const matchesAliases =
            action.aliases?.some((alias) => alias.toLowerCase().includes(lowerText)) ?? false;

        return matchesId || matchesTitle || matchesAliases;
    });
}

export function getCommandMenu($pos: ResolvedPos): NodeSpec['commandMenu'] {
    for (let depth = $pos.depth; depth > 0; depth--) {
        const {commandMenu} = $pos.node(depth).type.spec;
        if (commandMenu !== undefined) return commandMenu;
    }
    return undefined;
}

const CHARS_TO_HIDE = 4;
function needToHide(actions: readonly CommandAction[], text: string): boolean {
    let iter = 1;
    do {
        const prevInput = text.slice(0, text.length - iter);
        const prevActions = filterActions(actions, prevInput);
        if (prevActions.length) break;
        iter++;
    } while (iter < text.length && iter < CHARS_TO_HIDE);
    return iter >= CHARS_TO_HIDE;
}
