import {useCallback} from 'react';

import {Popup, type PopupPlacement, useToaster} from '@gravity-ui/uikit';

import {i18n} from 'src/i18n/forms';

import {ImageForm, type ImageFormProps} from '../../forms/ImageForm';
import {useBooleanState} from '../../react-utils/hooks';
import {useToolbarContext} from '../../toolbar';
import type {ClassNameProps} from '../../utils/classname';
import {type BatchUploadResult, type FileUploadHandler, batchUploadFiles} from '../../utils/upload';

const placement: PopupPlacement = ['bottom-start', 'top-start', 'bottom-end', 'top-end'];

export type ToolbarImagePopupProps = ClassNameProps & {
    uploadImages?: FileUploadHandler;
    onSuccessUpload?: (res: BatchUploadResult) => void;
    hide: () => void;
    anchorElement: HTMLElement | null;
} & Pick<ImageFormProps, 'onSubmit' | 'imageTitle' | 'uploadHint'>;

export const ToolbarImagePopup: React.FC<ToolbarImagePopupProps> = ({
    className,
    anchorElement,
    hide,
    onSubmit,
    uploadImages,
    onSuccessUpload,
    imageTitle,
    uploadHint,
}) => {
    const {focus, onAction} = useToolbarContext();
    const toaster = useToaster();
    const [loading, showLoading, hideLoading] = useBooleanState(false);

    const handleCancel = useCallback(() => {
        hide();
        focus();
    }, [focus, hide]);

    return (
        <Popup
            open
            anchorElement={anchorElement}
            onOpenChange={handleCancel}
            placement={placement}
            className={className}
        >
            <ImageForm
                autoFocus
                onAttach={
                    uploadImages &&
                    ((files) => {
                        showLoading();
                        batchUploadFiles(files, uploadImages).then(
                            (res) => {
                                hideLoading();
                                hide();
                                onSuccessUpload?.(res);
                            },
                            (err) => {
                                hideLoading();
                                toaster.add({
                                    theme: 'danger',
                                    name: 'toolbar_image_upload',
                                    title: i18n('image_upload_failed'),
                                    content: String(err),
                                });
                            },
                        );
                    })
                }
                onCancel={handleCancel}
                onSubmit={(data) => {
                    hide();
                    focus();
                    onSubmit(data);
                    onAction('addImage');
                }}
                loading={loading}
                imageTitle={imageTitle}
                uploadHint={uploadHint}
            />
        </Popup>
    );
};
