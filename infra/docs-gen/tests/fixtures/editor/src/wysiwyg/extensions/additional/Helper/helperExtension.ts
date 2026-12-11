import type {ExtensionBuilder} from '@gravity-ui/markdown-editor/core';

export const helperExtension = (builder: ExtensionBuilder) => {
    builder.addAction('runHelper', () => ({}));
};
