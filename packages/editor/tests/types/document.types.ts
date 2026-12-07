import type {Node, Schema} from 'prosemirror-model';

import type * as PublicPackage from '../../src';
import type * as Core from '../../src/core';
import {YfmConfigsSpecs, type YfmConfigsSpecsOptions} from '../../src/extensions/specs';
import {YfmSpecsPreset} from '../../src/presets/yfm-specs';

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

export function shouldAcceptEmptyYfmConfigOptions(builder: Core.ExtensionBuilder) {
    const options: YfmConfigsSpecsOptions = {};
    builder.use(YfmConfigsSpecs, options);
    builder.use(YfmSpecsPreset, {yfmConfigs: options});

    // @ts-expect-error Generic Markdown attributes are no longer supported.
    builder.use(YfmConfigsSpecs, {disableAttrs: true});
}
