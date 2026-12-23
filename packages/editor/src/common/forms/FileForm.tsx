import {useState} from 'react';

import {TextInput, type TextInputProps} from '@gravity-ui/uikit';
import isFunction from 'es-toolkit/compat/isFunction';

import {i18n} from 'src/i18n/forms';

import {type ClassNameProps, cn} from '../utils/classname';
import {enterKeyHandler} from '../utils/handlers';

import {TextInputFixed} from './TextInput';
import Form from './base';
import {ButtonAttach} from './components';
import {UploadForm} from './components/UploadForm';

const b = cn('file-form');

export type FileFormSubmitParams = {
    src: string;
    name: string;
};

export type FileFormProps = ClassNameProps & {
    autoFocus?: boolean;
    onSubmit(params: FileFormSubmitParams): void;
    onCancel(): void;
    onAttach?: (files: File[]) => void;
    loading?: boolean;
    uploadHint?: string;
};

export const FileForm: React.FC<FileFormProps> = ({
    className,
    autoFocus,
    onCancel,
    onSubmit,
    onAttach,
    loading,
    uploadHint,
}) => {
    const {t} = i18n.useTranslation();
    const [src, setSrc] = useState('');
    const [name, setName] = useState('');

    const handleSubmit = () => {
        onSubmit({
            src: src.trim(),
            name: name.trim(),
        });
    };
    const inputEnterKeyHandler: TextInputProps['onKeyDown'] = enterKeyHandler(handleSubmit);

    return (
        <UploadForm
            className={b(null, [className])}
            attach={
                isFunction(onAttach) && (
                    <>
                        <Form.Layout>{uploadHint ?? t('file_upload_help')}</Form.Layout>
                        <Form.Footer onCancel={onCancel}>
                            <ButtonAttach
                                multiple
                                buttonProps={{
                                    size: 's',
                                    view: 'action',
                                    loading,
                                }}
                                onUpdate={onAttach}
                            >
                                {t('common_action_upload')}
                            </ButtonAttach>
                        </Form.Footer>
                    </>
                )
            }
            link={
                <>
                    <Form.Layout>
                        <Form.Row
                            label={t('common_link')}
                            help={t('file_link_help')}
                            control={
                                <TextInputFixed
                                    size="s"
                                    view="normal"
                                    value={src}
                                    onUpdate={setSrc}
                                    placeholder="https://"
                                    autoFocus={autoFocus}
                                    className={b('input', {type: 'link'})}
                                    onKeyDown={inputEnterKeyHandler}
                                />
                            }
                        />
                        <Form.Row
                            label={t('file_name')}
                            control={
                                <TextInput
                                    size="s"
                                    view="normal"
                                    value={name}
                                    onUpdate={setName}
                                    className={b('input', {type: 'name'})}
                                    onKeyDown={inputEnterKeyHandler}
                                />
                            }
                        />
                    </Form.Layout>
                    <Form.Footer onCancel={onCancel} onSubmit={handleSubmit} />
                </>
            }
        />
    );
};
