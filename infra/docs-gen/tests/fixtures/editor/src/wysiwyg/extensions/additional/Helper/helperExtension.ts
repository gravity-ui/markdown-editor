import type {ExtensionBuilder} from '@gravity-ui/markdown-editor/wysiwyg/core';

export const helperExtension = (builder: ExtensionBuilder) => {
    builder.addAction('runHelper', () => ({}));
};
