import {Button} from '@gravity-ui/uikit';

import {i18n} from 'src/i18n/forms';

import {type ClassNameProps, cn} from '../../utils/classname';

import './FormFooter.scss';

const b = cn('form-footer');

export type FormFooterProps = ClassNameProps & {
    onCancel?(): void;
    onSubmit?(): void;
    children?: React.ReactNode;
};

export const FormFooter: React.FC<FormFooterProps> = ({
    className,
    onCancel,
    onSubmit,
    children,
}) => {
    const {t} = i18n.useTranslation();

    return (
        <div className={b(null, [className])}>
            {onCancel && (
                <Button size="s" view="flat-secondary" onClick={onCancel}>
                    {t('common_action_cancel')}
                </Button>
            )}
            {onSubmit && (
                <Button size="s" view="action" onClick={onSubmit}>
                    {t('common_action_submit')}
                </Button>
            )}
            {children}
        </div>
    );
};
