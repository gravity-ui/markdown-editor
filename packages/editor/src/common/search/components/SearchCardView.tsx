import {DelayedTextInput, FormRow} from '@gravity-ui/components';
import {Xmark} from '@gravity-ui/icons';
import {Button, Card, Checkbox, type DOMProps, Flex, Icon, Text, sp} from '@gravity-ui/uikit';

import {cn} from 'src/common/utils/classname';
import {i18n} from 'src/i18n/search';

import {SearchQA} from '../qa';
import type {SearchCounter, SearchState} from '../types';

import {SearchTextInput} from './SearchTextInput';

import './SearchCardView.scss';

export type SearchCardViewProps = DOMProps & {
    inputRef?: React.Ref<HTMLInputElement>;
    counter?: SearchCounter;
    searchState: SearchState;
    onClose: () => void;
    onSearchChange: (value: string) => void;
    onReplacementChange: (value: string) => void;
    onFindPrevious: () => void;
    onFindNext: () => void;
    onReplace: () => void;
    onReplaceAll: () => void;
    onWholeWordChange: (value: boolean) => void;
    onCaseSensitiveChange: (value: boolean) => void;
};

const b = cn('search-card');

export const SearchCardView: React.FC<SearchCardViewProps> = ({
    style,
    className,
    inputRef,

    counter,
    searchState,
    onClose,
    onSearchChange,
    onReplacementChange,
    onFindPrevious,
    onFindNext,
    onReplace,
    onReplaceAll,
    onWholeWordChange,
    onCaseSensitiveChange,
}) => {
    const {t} = i18n.useTranslation();

    return (
        <Card
            size="l"
            style={style}
            className={b(null, [className, sp({pt: 4, pb: 5, pl: 5, pr: 5})])}
        >
            <Flex
                marginBlockEnd="spacing-5"
                alignItems="center"
                justifyContent="space-between"
                className={b('header')}
            >
                <Text variant="subheader-2" className={b('title')}>
                    {t('title')}
                </Text>
                <Button
                    size="m"
                    view="flat"
                    onClick={onClose}
                    aria-label={t('action_close')}
                    qa={SearchQA.CloseBtn}
                >
                    <Icon data={Xmark} />
                </Button>
            </Flex>

            <FormRow direction="row" label={t('title_search')} className={b('row', sp({mb: 4}))}>
                <SearchTextInput
                    controlRef={inputRef}
                    counter={counter}
                    onFindNext={onFindNext}
                    onFindPrevious={onFindPrevious}
                    className={sp({mb: 2})}
                    onUpdate={onSearchChange}
                    value={searchState.search}
                    delay={300}
                />

                <Checkbox
                    size="m"
                    onUpdate={onCaseSensitiveChange}
                    checked={searchState.caseSensitive}
                    qa={SearchQA.CaseSensitiveCheck}
                    className={sp({mr: 4})}
                >
                    {t('label_case-sensitive')}
                </Checkbox>

                <Checkbox
                    size="m"
                    checked={searchState.wholeWord}
                    onUpdate={onWholeWordChange}
                    qa={SearchQA.WholeWordCheck}
                >
                    {t('label_whole-word')}
                </Checkbox>
            </FormRow>

            <FormRow direction="row" label={t('title_replace')} className={b('row', sp({mb: 5}))}>
                <DelayedTextInput
                    size="l"
                    delay={300}
                    value={searchState.replace}
                    onUpdate={onReplacementChange}
                    qa={SearchQA.ReplaceInput}
                />
            </FormRow>

            <Flex justifyContent="flex-end" gap="spacing-2" className={b('footer')}>
                <Button
                    size="l"
                    view="normal"
                    onClick={onReplaceAll}
                    disabled={!searchState.search}
                    qa={SearchQA.ReplaceAllBtn}
                >
                    {t('action_replace_all')}
                </Button>
                <Button
                    view="action"
                    size="l"
                    disabled={!searchState.search}
                    onClick={onReplace}
                    qa={SearchQA.ReplaceBtn}
                >
                    {t('action_replace')}
                </Button>
            </Flex>
        </Card>
    );
};
