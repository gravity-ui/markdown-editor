import type {ExtensionAuto} from '@gravity-ui/markdown-editor';

import {editorInEditorNodeName} from './const';
import {parseEditorFences, parser} from './parser';
import {schema} from './schema';
import {serializer} from './serializer';

export const EditorInEditorSpecs: ExtensionAuto = (builder) => {
    builder
        .configureMd(parseEditorFences)
        .addNodeSpec(editorInEditorNodeName, () => schema)
        .addMarkdownTokenParserSpec(editorInEditorNodeName, () => parser)
        .addNodeSerializerSpec(editorInEditorNodeName, () => serializer);
};
