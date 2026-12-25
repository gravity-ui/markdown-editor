import {useState} from 'react';

import {TextInput, type TextInputProps, useUniqId} from '@gravity-ui/uikit';
import isFunction from 'es-toolkit/compat/isFunction';

import {i18n} from 'src/i18n/forms';

import {type ClassNameProps, cn} from '../utils/classname';
import {enterKeyHandler} from '../utils/handlers';

import {TextInputFixed} from './TextInput';
import Form from './base';
import {ButtonAttach, NumberInput} from './components';
import {UploadForm} from './components/UploadForm';

import './ImageForm.scss';

const b = cn('image-form');

export type ImageFormSubmitParams = {
    url: string;
    name: string;
    alt: string;
    width?: number;
    height?: number;
};

export type ImageFormProps = ClassNameProps & {
    autoFocus?: boolean;
    onSubmit(params: ImageFormSubmitParams): void;
    onCancel(): void;
    onAttach?: (files: File[]) => void;
    loading?: boolean;
    imageTitle?: string;
    uploadHint?: string;
    fields?: readonly ('name' | 'alt' | 'size')[];
    multiple?: boolean;
    accept?: string;
};

export const ImageForm: React.FC<ImageFormProps> = ({
    className,
    autoFocus,
    onCancel,
    onSubmit,
    onAttach,
    loading,
    imageTitle: providedName,
    uploadHint,
    fields = ['name', 'alt', 'size'],
    multiple = true,
    accept = 'image/*',
}) => {
    const {t} = i18n.useTranslation();
    const [url, setUrl] = useState('');
    const [name, setName] = useState(providedName ?? '');
    const [alt, setAlt] = useState('');
    const [width, setWidth] = useState<number | undefined>();
    const [height, setHeight] = useState<number | undefined>();

    const linkLabelId = useUniqId();
    const handleSubmit = () => {
        const data: ImageFormSubmitParams = {
            url: url.trim(),
            name: name.trim(),
            alt: alt.trim(),
        };
        if (typeof width === 'number' && width >= 0) data.width = width;
        if (typeof height === 'number' && height >= 0) data.height = height;
        onSubmit(data);
    };
    // Submitting can move the focus to a button, and the same Enter would press it.
    const inputEnterKeyHandler: TextInputProps['onKeyDown'] = enterKeyHandler((event) => {
        event.preventDefault();
        handleSubmit();
    });

    return (
        <UploadForm
            className={b(null, [className])}
            attach={
                isFunction(onAttach) && (
                    <>
                        <Form.Layout>{uploadHint ?? t('image_upload_help')}</Form.Layout>
                        <Form.Footer onCancel={onCancel}>
                            <ButtonAttach
                                multiple={multiple}
                                accept={accept}
                                onUpdate={onAttach}
                                buttonProps={{size: 's', view: 'action', loading}}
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
                            label={<span id={linkLabelId}>{t('common_link')}</span>}
                            control={
                                <TextInputFixed
                                    size="s"
                                    view="normal"
                                    value={url}
                                    onUpdate={setUrl}
                                    controlProps={{'aria-labelledby': linkLabelId}}
                                    placeholder="https://"
                                    autoFocus={autoFocus}
                                    className={b('input', {type: 'link'})}
                                    onKeyDown={inputEnterKeyHandler}
                                />
                            }
                        />
                        {fields.includes('name') && (
                            <Form.Row
                                label={t('image_name')}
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
                        )}
                        {fields.includes('alt') && (
                            <Form.Row
                                label={t('image_alt')}
                                help={t('image_alt_help')}
                                control={
                                    <TextInput
                                        size="s"
                                        view="normal"
                                        value={alt}
                                        onUpdate={setAlt}
                                        className={b('input', {type: 'alt'})}
                                        onKeyDown={inputEnterKeyHandler}
                                    />
                                }
                            />
                        )}
                        {fields.includes('size') && (
                            <Form.Row
                                label={t('common_sizes')}
                                control={
                                    <div className={b('size-controls')}>
                                        <NumberInput
                                            min={0}
                                            size="s"
                                            view="normal"
                                            value={width}
                                            onUpdate={setWidth}
                                            placeholder={t('image_size_width')}
                                            className={b('input', {type: 'width'})}
                                            onKeyDown={inputEnterKeyHandler}
                                        />
                                        x
                                        <NumberInput
                                            min={0}
                                            size="s"
                                            view="normal"
                                            value={height}
                                            onUpdate={setHeight}
                                            placeholder={t('image_size_height')}
                                            className={b('input', {type: 'height'})}
                                            onKeyDown={inputEnterKeyHandler}
                                        />
                                    </div>
                                }
                            />
                        )}
                    </Form.Layout>
                    <Form.Footer onCancel={onCancel} onSubmit={handleSubmit} />
                </>
            }
        />
    );
};
