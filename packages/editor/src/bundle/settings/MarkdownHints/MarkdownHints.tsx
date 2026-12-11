import {Fragment, memo} from 'react';

import {Link} from '@gravity-ui/uikit';

import {cn} from 'src/common/utils/classname';

import {i18n} from '.././../../i18n/md-hints';

import './MarkdownHints.scss';

const b = cn('markdown-hints');

export const MarkdownHints = memo(function MarkdownHints() {
    const {t} = i18n.useTranslation();
    const hints = [
        {title: t('header_title'), hint: t('header_hint')},
        {title: t('italic_title'), hint: t('italic_hint')},
        {title: t('bold_title'), hint: t('bold_hint')},
        {title: t('strikethrough_title'), hint: t('strikethrough_hint')},
        {title: t('blockquote_title'), hint: t('blockquote_hint')},
        {title: t('code_title'), hint: t('code_hint')},
        {title: t('link_title'), hint: t('link_hint')},
        {title: t('image_title'), hint: t('image_hint')},
        {title: t('list_title'), hint: t('list_hint')},
        {title: t('numbered-list_title'), hint: t('numbered-list_hint')},
    ];

    return (
        <div className={b()}>
            <div className={b('grid')}>
                {hints.map((hint, index) => (
                    <Fragment key={`md-hint-${index}`}>
                        <span className={b('title')}>{hint.title}</span>
                        <span className={b('hint')}>{hint.hint}</span>
                    </Fragment>
                ))}
            </div>

            <Link href={t('documentation_link')} target="_blank" className={b('docs-link')}>
                {t('documentation')}
            </Link>
        </div>
    );
});

MarkdownHints.displayName = 'MarkdownHints';
