import {
    ToolbarFilePopup,
    type ToolbarFilePopupProps,
} from 'src/common/toolbars/components/ToolbarFilePopup';
import type {MToolbarBaseProps} from 'src/markup/toolbars/types';

import {type FileItem, insertFiles} from '../../commands';

import {useMarkupToolbarContext} from './context';

export type MToolbarFilePopupProps = MToolbarBaseProps &
    Pick<ToolbarFilePopupProps, 'anchorElement' | 'hide'>;

export const MToolbarFilePopup: React.FC<MToolbarFilePopupProps> = ({
    hide,
    anchorElement,
    editor,
    className,
}) => {
    const {uploadHandler} = useMarkupToolbarContext();

    return (
        <ToolbarFilePopup
            hide={hide}
            anchorElement={anchorElement}
            className={className}
            onSubmit={(fileParams) => insertFiles([fileParams])(editor.cm)}
            uploadHandler={uploadHandler}
            onSuccessUpload={(res) => {
                insertFiles(
                    res.success.map<FileItem>(({result, file}) => ({
                        src: result.url,
                        name: result.name ?? file.name,
                        type: result.type ?? file.type,
                    })),
                )(editor.cm);
            }}
        />
    );
};
