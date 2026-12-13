import {memo} from 'react';

import {Select, type SelectOptionProps} from '@gravity-ui/uikit';
import {ListVirtualizer} from '@gravity-ui/uikit/virtualizer';

import {useToolbarContext} from 'src/common/toolbar';
import {cn} from 'src/common/utils/classname';
import {i18n} from 'src/i18n/codeblock';
import {i18n as i18nPlaceholder} from 'src/i18n/placeholder';

import {PlainTextLang} from '../const';

const bCodeBlock = cn('code-block');

export type CodeLangSelectProps = {
    lang: string;
    selectItems: SelectOptionProps[];
    mapping: Record<string, string>;
    onChange: (value: string) => void;
};

export const CodeLangSelect: React.FC<CodeLangSelectProps> = memo<CodeLangSelectProps>(
    function CodeLangSelect({lang, onChange, selectItems, mapping}) {
        const {focus} = useToolbarContext();
        const value = mapping[lang] || lang || PlainTextLang;

        return (
            <ListVirtualizer>
                <Select
                    size="m"
                    width="max"
                    disablePortal
                    value={[value]}
                    onUpdate={([language]) => onChange(language)}
                    onOpenChange={(open, _event, reason) => {
                        if (!open && (reason === 'escape-key' || reason === 'option-action')) {
                            focus();
                        }
                    }}
                    options={selectItems}
                    filterable
                    filterPlaceholder={i18nPlaceholder('select_filter')}
                    popupClassName={bCodeBlock('select-popup')}
                    className={bCodeBlock('select-button')}
                    renderEmptyOptions={() => (
                        <div className={bCodeBlock('select-empty')}>{i18n('empty_option')}</div>
                    )}
                />
            </ListVirtualizer>
        );
    },
);
