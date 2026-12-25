import {useCallback} from 'react';

import {Popup, type PopupPlacement, useToaster} from '@gravity-ui/uikit';

import {i18n} from 'src/i18n/forms';

import {FileForm, type FileFormProps} from '../../forms/FileForm';
import {useBooleanState} from '../../react-utils/hooks';
import {useToolbarContext} from '../../toolbar';
import type {ClassNameProps} from '../../utils/classname';
import {type BatchUploadResult, type FileUploadHandler, batchUploadFiles} from '../../utils/upload';

const placement: PopupPlacement = ['bottom-start', 'top-start', 'bottom-end', 'top-end'];

export type ToolbarFilePopupProps = ClassNameProps & {
    hide: () => void;
    anchorElement: HTMLElement | null;

    uploadHandler?: FileUploadHandler;
    onSuccessUpload?: (result: BatchUploadResult) => void;
} & Pick<FileFormProps, 'onSubmit' | 'uploadHint'>;

export const ToolbarFilePopup: React.FC<ToolbarFilePopupProps> = ({
    className,
    hide,
    anchorElement,

    onSubmit,
    uploadHandler,
    onSuccessUpload,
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
            modal
            onOpenChange={handleCancel}
            anchorElement={anchorElement}
            placement={placement}
            className={className}
        >
            <FileForm
                autoFocus
                onAttach={
                    uploadHandler &&
                    ((files) => {
                        showLoading();
                        batchUploadFiles(files, uploadHandler).then(
                            (res) => {
                                hideLoading();
                                hide();
                                onSuccessUpload?.(res);
                            },
                            (error) => {
                                hideLoading();
                                toaster.add({
                                    theme: 'danger',
                                    name: 'toolbar_file_upload',
                                    title: i18n('file_upload_failed'),
                                    content: String(error),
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
                    onAction('addFile');
                }}
                loading={loading}
                uploadHint={uploadHint}
            />
        </Popup>
    );
};
