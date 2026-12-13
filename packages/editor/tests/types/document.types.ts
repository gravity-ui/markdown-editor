import type {Node, Schema} from 'prosemirror-model';

import type * as PublicPackage from '../../src/wysiwyg';
import type * as Core from '../../src/wysiwyg/core';

interface PreviewEnvironment {
    pageId: string;
}

export function shouldParseWithAnApplicationEnvironment(
    parser: Core.Parser,
    env: PreviewEnvironment,
) {
    const doc: Node = parser.parse('text', env);
    return doc;
}

export function shouldExposeReadonlyDocumentAndSchema(editor: Core.WysiwygEditor) {
    const publicEditor: PublicPackage.WysiwygEditor = editor;
    const doc: Node = editor.doc;
    const schema: Schema = editor.schema;
    const publicDoc: Node = publicEditor.doc;
    const publicSchema: Schema = publicEditor.schema;

    // @ts-expect-error The document getter is read-only.
    publicEditor.doc = publicDoc;
    // @ts-expect-error The schema getter is read-only.
    publicEditor.schema = publicSchema;

    return {doc, schema, publicDoc, publicSchema};
}
