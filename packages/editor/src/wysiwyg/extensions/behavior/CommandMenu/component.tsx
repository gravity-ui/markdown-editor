import {useLayoutEffect} from 'react';

import {HelpMark, Hotkey, Icon, Popup, type PopupPlacement, useLang} from '@gravity-ui/uikit';
// TODO: migrate to List from '@gravity-ui/uikit'
import {List} from '@gravity-ui/uikit/legacy';

import {ErrorLoggerBoundary} from 'src/common/react-utils/ErrorBoundary';
import {PreviewTooltip} from 'src/common/toolbar/PreviewTooltip';
import type {ArrayCarousel} from 'src/common/utils/carousel';
import {cn} from 'src/common/utils/classname';
import {i18n} from 'src/i18n/suggest';

import type {AutocompletePopupProps} from '../../../utils/autocomplete-popup';

import type {CommandAction} from './types';

import './component.scss';

const b = cn('command-menu');
const placement: PopupPlacement = ['bottom-start', 'top-start', 'bottom-end', 'top-end'];

const ITEM_HEIGHT = 28; // px
const VISIBLE_ITEMS_COUNT = 10;
const MAX_LIST_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS_COUNT; // px
function calcListHeight(itemsCount: number): number | undefined {
    if (itemsCount <= 0) return undefined;
    return Math.min(MAX_LIST_HEIGHT, itemsCount * ITEM_HEIGHT);
}

export type CommandMenuComponentProps = AutocompletePopupProps & {
    getActions(): ArrayCarousel<CommandAction>;
    onSelectionChange(id: string | undefined, index: number): void;
    onItemClick(item: CommandAction): void;
};

export const CommandMenuComponent: React.FC<CommandMenuComponentProps> = ({
    anchorElement,
    getActions,
    onSelectionChange,
    onItemClick,
    onOpenChange,
}) => {
    useLang();
    const actions = getActions();
    const selectedId = actions.currentItem?.id;
    const selectedIndex = actions.currentIndex;
    useLayoutEffect(
        () => onSelectionChange(selectedId, selectedIndex),
        [onSelectionChange, selectedId, selectedIndex],
    );
    if (!anchorElement) return null;

    return (
        <Popup
            open
            anchorElement={anchorElement}
            placement={placement}
            onOpenChange={onOpenChange}
            qa="g-md-toolbar-command-menu"
        >
            <div className={b()}>
                <List<CommandAction>
                    virtualized
                    items={actions.array as CommandAction[]}
                    sortable={false}
                    filterable={false}
                    emptyPlaceholder={i18n('empty-msg')}
                    itemHeight={ITEM_HEIGHT}
                    itemsHeight={calcListHeight(actions.array.length)}
                    renderItem={renderItem}
                    deactivateOnLeave={false}
                    activeItemIndex={selectedIndex}
                    onItemClick={onItemClick}
                    className={b('list')}
                    itemClassName={b('list-item')}
                />
            </div>
        </Popup>
    );
};

function renderItem({id, title, icon, hotkey, hint, preview}: CommandAction): React.ReactNode {
    const hintText = typeof hint === 'function' ? hint() : hint;

    return (
        <PreviewTooltip preview={preview}>
            <div key={id} className={b('item', {id})}>
                <Icon data={icon.data} size={20} className={b('item-icon')} />
                <div className={b('item-body')}>
                    <span className={b('item-title')}>
                        {typeof title === 'function' ? title() : title}
                    </span>
                    <div className={b('item-extra')}>
                        {hotkey && <Hotkey value={hotkey} className={b('item-hotkey')} />}
                        {hintText && <HelpMark className={b('item-hint')}>{hintText}</HelpMark>}
                    </div>
                </div>
            </div>
        </PreviewTooltip>
    );
}

export function render(props: CommandMenuComponentProps): React.ReactNode {
    return (
        <ErrorLoggerBoundary>
            <CommandMenuComponent {...props} />
        </ErrorLoggerBoundary>
    );
}
