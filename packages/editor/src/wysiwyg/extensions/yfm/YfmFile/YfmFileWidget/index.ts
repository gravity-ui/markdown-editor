import type {FileUploadHandler} from 'src/common/utils/upload';

import type {Action, ExtensionAuto} from '../../../../core';

import {addFileWidget} from './actions';

const addFileAction = 'addFile';

export type YfmFileWidgetOptions = {
    fileUploadHandler?: FileUploadHandler;
};

export const YfmFileWidget: ExtensionAuto<YfmFileWidgetOptions> = (builder, opts) => {
    builder.addAction(addFileAction, (deps) => addFileWidget(deps, opts.fileUploadHandler));
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [addFileAction]: Action;
        }
    }
}
