import type {ExtensionAuto} from '@gravity-ui/markdown-editor';

import {EditorInEditorNodeView} from './EditorInEditorNodeView/NodeView';
import {EditorInEditorSpecs} from './EditorInEditorSpecs/EditorInEditorSpecs';
import {editorInEditorNodeName} from './EditorInEditorSpecs/const';

export const EditorInEditor: ExtensionAuto = (builder) => {
    builder
        .use(EditorInEditorSpecs)
        .addNodeView(
            editorInEditorNodeName,
            () => (node, view, getPos) => new EditorInEditorNodeView(node, view, getPos),
        );
};
