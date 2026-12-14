import {i18n} from 'src/i18n/action-previews';

import {cn} from '../../utils/classname';

import {ActionPreview} from './ActionPreview';

import './ActionPreview.scss';

const b = cn('action-preview');

export const TextPreview = () => {
    const {t} = i18n.useTranslation();

    return (
        <ActionPreview>
            <p className={b('text')}>{t('text')}</p>
        </ActionPreview>
    );
};
