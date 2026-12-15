import type {EditorState} from 'prosemirror-state';

import type {FileUploadHandler} from 'src/common/utils/upload';

import type {ActionSpec, ExtensionDeps} from '../../../../core';
import {canStartInlineInsert} from '../../../../utils/schema';
import {YfmFileAttr, fileType} from '../YfmFileSpecs';

import {addWidget} from './widget';

const canAddFile = (state: EditorState) =>
    canStartInlineInsert(
        state.selection,
        fileType(state.schema).create({[YfmFileAttr.Link]: '', [YfmFileAttr.Name]: ''}),
    );

export const addFileWidget: (deps: ExtensionDeps, uploadFiles?: FileUploadHandler) => ActionSpec = (
    deps,
    uploadFiles,
) => ({
    isEnable: canAddFile,
    run(state, dispatch) {
        if (canAddFile(state)) dispatch(addWidget(state.tr, deps, uploadFiles));
    },
});
