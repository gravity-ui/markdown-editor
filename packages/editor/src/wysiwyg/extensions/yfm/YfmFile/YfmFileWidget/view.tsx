import {useCallback} from 'react';

import {Popup, type PopupPlacement} from '@gravity-ui/uikit';
import {useMountedState} from 'react-use';

import {FileForm, type FileFormProps} from 'src/common/forms/FileForm';
import {useBooleanState, useElementState} from 'src/common/react-utils/hooks';
import {cn} from 'src/common/utils/classname';
import {i18n} from 'src/i18n/widgets';

import './view.scss';

const b = cn('file-placeholder');
const placement: PopupPlacement = ['bottom-start', 'top-start', 'bottom-end', 'top-end'];

export type FilePlaceholderProps = {
    onCancel: () => void;
    onSubmit: FileFormProps['onSubmit'];
    onAttach?: (files: File[]) => Promise<void>;
};

export const FilePlaceholder: React.FC<FilePlaceholderProps> = ({onCancel, onSubmit, onAttach}) => {
    const isMounted = useMountedState();
    const [loading, showLoading, hideLoading] = useBooleanState(false);
    const [anchor, setAnchor] = useElementState();
    const attachHandler = useCallback<NonNullable<FileFormProps['onAttach']>>(
        (files) => {
            if (!onAttach) return;
            if (isMounted()) {
                showLoading();
                onAttach(files).finally(() => {
                    if (isMounted()) {
                        hideLoading();
                    }
                });
            }
        },
        [isMounted, onAttach, showLoading, hideLoading],
    );

    return (
        <>
            <span ref={setAnchor} className={b()}>
                {/* eslint-disable-next-line jsx-a11y/anchor-is-valid */}
                <a href="#" className="yfm-file">
                    <span className="yfm-file__icon" />
                    {i18n('file')}
                </a>
            </span>
            <Popup open modal onOpenChange={onCancel} anchorElement={anchor} placement={placement}>
                <FileForm
                    autoFocus
                    loading={loading}
                    onCancel={onCancel}
                    onSubmit={onSubmit}
                    onAttach={onAttach && attachHandler}
                />
            </Popup>
        </>
    );
};
