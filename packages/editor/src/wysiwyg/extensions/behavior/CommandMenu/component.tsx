import {Fragment, useLayoutEffect} from 'react';

import {HelpMark, Hotkey, Icon, Popup, type PopupPlacement} from '@gravity-ui/uikit';
// TODO: migrate to List from '@gravity-ui/uikit'
import {List} from '@gravity-ui/uikit/legacy';
import isFunction from 'es-toolkit/compat/isFunction';

import {ErrorLoggerBoundary} from 'src/common/react-utils/ErrorBoundary';
import {PreviewTooltip} from 'src/common/toolbar/PreviewTooltip';
import {renderToolbarLabel} from 'src/common/toolbar/labels';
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

export type CommandMenuItem = Pick<
    CommandAction,
    'id' | 'title' | 'icon' | 'hotkey' | 'hint' | 'preview'
>;

export type CommandMenuComponentProps = AutocompletePopupProps & {
    currentIndex?: number;
    items: readonly CommandMenuItem[];
    localizedActions: readonly CommandAction[];
    onTitleChange(action: CommandAction, title: string): void;
    onItemClick(itemIndex: number): void;
};

export const CommandMenuComponent: React.FC<CommandMenuComponentProps> = ({
    anchorElement,
    currentIndex,
    items,
    localizedActions,
    onTitleChange,
    onItemClick,
    onOpenChange,
}) => {
    const {t} = i18n.useTranslation();
    if (!anchorElement) return null;

    return (
        <Popup
            open
            anchorElement={anchorElement}
            placement={placement}
            onOpenChange={onOpenChange}
            qa="g-md-toolbar-command-menu"
        >
            {localizedActions.map((action) => (
                <Fragment key={action.id}>
                    {renderToolbarLabel(action.title, (title) => (
                        <ReportTitle report={() => onTitleChange(action, title)} />
                    ))}
                </Fragment>
            ))}
            <div className={b()}>
                <List<CommandMenuItem>
                    virtualized
                    items={items as CommandMenuItem[]}
                    sortable={false}
                    filterable={false}
                    emptyPlaceholder={t('empty-msg')}
                    itemHeight={ITEM_HEIGHT}
                    itemsHeight={calcListHeight(items.length)}
                    renderItem={renderItem}
                    deactivateOnLeave={false}
                    activeItemIndex={currentIndex}
                    onItemClick={(_item, index) => onItemClick(index)}
                    className={b('list')}
                    itemClassName={b('list-item')}
                />
            </div>
        </Popup>
    );
};

function renderItem({id, title, icon, hotkey, hint, preview}: CommandMenuItem): React.ReactNode {
    const titleText = isFunction(title) ? title() : title;

    return (
        <PreviewTooltip preview={preview}>
            <div key={id} className={b('item', {id})}>
                <Icon data={icon.data} size={20} className={b('item-icon')} />
                <div className={b('item-body')}>
                    <span className={b('item-title')}>{titleText}</span>
                    <div className={b('item-extra')}>
                        {hotkey && <Hotkey value={hotkey} className={b('item-hotkey')} />}
                        {renderToolbarLabel(
                            hint,
                            (text) =>
                                text && <HelpMark className={b('item-hint')}>{text}</HelpMark>,
                        )}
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

function ReportTitle({report}: {report: () => void}) {
    useLayoutEffect(report, [report]);
    return null;
}
