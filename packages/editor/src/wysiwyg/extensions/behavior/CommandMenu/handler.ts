import type {EditorState} from 'prosemirror-state';
import type {EditorView} from 'prosemirror-view';

import type {Logger} from 'src/common/logger';
import type {RendererItem} from 'src/common/react-renderer';
import {isLocalizedToolbarLabel} from 'src/common/toolbar/labels';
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

import {type CommandMenuComponentProps, render} from './component';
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
    #localizedActions: readonly CommandAction[] = [];
    #titles = new WeakMap<CommandAction, string>();
    #titlesRefreshFor?: RendererItem;
    #waitingForPresetTitles = false;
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

        this.#logger.action({source: 'command-menu', action: action.id});
    }

    private filterActions(): boolean {
        const currentItem = this.#filteredActionsCarousel?.currentItem;
        const inputText = this.#filterText;

        const enabledActions = this.actions.filter((action) =>
            action.isEnable(this.#actionStorage),
        );
        this.#localizedActions = enabledActions.filter(({title}) => isLocalizedToolbarLabel(title));

        let filteredActions = enabledActions;
        let needToClose = false;

        if (inputText) {
            const search = (text: string) => filterActions(enabledActions, text, this.getTitle);
            filteredActions = search(inputText);
            needToClose =
                !filteredActions.length && this.titlesReady && needToHide(search, inputText);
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

    private get titlesReady(): boolean {
        return this.#localizedActions.every((action) => this.#titles.has(action));
    }

    private refreshAfterPresetChange(view: EditorView) {
        const needToClose = this.filterActions();
        this.#waitingForPresetTitles = !this.titlesReady;
        if (!this.actions.length || needToClose) {
            this.#menuRenderItem?.remove();
            this.#menuRenderItem = undefined;
            this.closeAutocomplete(view);
        } else {
            this.render();
        }
    }

    private render() {
        this.findAnchor();
        const viewItems = this.#filteredActionsCarousel?.array ?? [];
        this.#menuProps = {
            anchorElement: this.#anchor,
            currentIndex: this.#filteredActionsCarousel?.currentIndex,
            localizedActions: this.#localizedActions,
            items: viewItems.map((action) => ({...action, title: this.getTitle(action)})),
            onTitleChange: this.onTitleChange,
            onItemClick: this.onItemClick,
            onOpenChange: this.#popupCloser?.popupOpenChangeHandler,
        };
        this.#menuRenderItem = this.#menuRenderItem ?? this.createMenuRenderItem();
        this.#menuRenderItem.rerender();
    }

    private getTitle = (action: CommandAction): string =>
        this.#titles.get(action) ?? getActionTitle(action);

    private onTitleChange = (action: CommandAction, title: string) => {
        const menu = this.#menuRenderItem;
        if (!menu || this.#titles.get(action) === title) return;

        this.#titles.set(action, title);
        if (this.#titlesRefreshFor === menu) return;

        // Refresh once after all changed labels are reported.
        this.#titlesRefreshFor = menu;
        queueMicrotask(() => {
            const view = this.#view;
            if (this.#menuRenderItem !== menu || !view) return;

            this.#titlesRefreshFor = undefined;
            if (this.#waitingForPresetTitles) {
                this.refreshAfterPresetChange(view);
            } else {
                this.filterActions();
                this.render();
            }
        });
    };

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
        this.#localizedActions = [];
        this.#titles = new WeakMap();
        this.#titlesRefreshFor = undefined;
        this.#waitingForPresetTitles = false;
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

export function filterActions(
    actions: readonly CommandAction[],
    text: string,
    getTitle = getActionTitle,
): CommandAction[] {
    const lowerText = text.toLowerCase();
    return actions.filter((action) => {
        const matchesId = action.id.toLowerCase().includes(lowerText);
        const matchesTitle = getTitle(action).toLowerCase().includes(lowerText);
        const matchesAliases =
            action.aliases?.some((alias) => alias.toLowerCase().includes(lowerText)) ?? false;

        return matchesId || matchesTitle || matchesAliases;
    });
}

function getActionTitle(action: CommandAction): string {
    return typeof action.title === 'function' ? action.title() : action.title;
}

const CHARS_TO_HIDE = 4;
function needToHide(search: (text: string) => CommandAction[], text: string): boolean {
    let iter = 1;
    do {
        const prevInput = text.slice(0, text.length - iter);
        if (search(prevInput).length) break;
        iter++;
    } while (iter < text.length && iter < CHARS_TO_HIDE);
    return iter >= CHARS_TO_HIDE;
}
