import {i18n} from 'src/i18n/action-previews';

import {cn} from '../../utils/classname';

import {ActionPreview} from './ActionPreview';

import './ActionPreview.scss';

const b = cn('action-preview');

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export const HeadingPreview = ({level}: {level: HeadingLevel}) => {
    const {t} = i18n.useTranslation();
    const Heading = `h${level}` as const;

    return (
        <ActionPreview>
            <Heading>{t('heading')}</Heading>
            <p className={b('text-with-head')}>{t('text-with-head')}</p>
        </ActionPreview>
    );
};
