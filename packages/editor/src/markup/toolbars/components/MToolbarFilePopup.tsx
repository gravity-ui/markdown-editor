import {useToolbarContext} from 'src/common/toolbar';
import {
    ToolbarFilePopup,
    type ToolbarFilePopupProps,
} from 'src/common/toolbars/components/ToolbarFilePopup';
import type {CodeEditor} from 'src/markup/editor';

import {type FileItem, insertFiles} from '../../commands';

import {useMarkupToolbarContext} from './context';

export type MToolbarFilePopupProps = Pick<
    ToolbarFilePopupProps,
    'anchorElement' | 'className' | 'hide'
>;

export const MToolbarFilePopup: React.FC<MToolbarFilePopupProps> = ({
    hide,
    anchorElement,
    className,
}) => {
    const {editor} = useToolbarContext<CodeEditor>();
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
