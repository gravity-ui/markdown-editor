import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state';
import type {ExtensionAuto} from '@gravity-ui/markdown-editor/wysiwyg/core';

import {Mermaid, insertMermaidDiagram} from '@gravity-ui/markdown-editor-yfm-mermaid-extension';
import {insertMermaidDiagram as markupCommand} from '@gravity-ui/markdown-editor-yfm-mermaid-extension/markup';
import {
    type MermaidOptions,
    Mermaid as wysiwygExtension,
} from '@gravity-ui/markdown-editor-yfm-mermaid-extension/wysiwyg';

export function shouldExposeMarkupCommands() {
    const combined: StateCommand = insertMermaidDiagram;
    const markup: StateCommand = markupCommand;
    return {combined, markup};
}

export function shouldExposeWysiwygExtensions() {
    const combined: ExtensionAuto<MermaidOptions> = Mermaid;
    const wysiwyg: ExtensionAuto<MermaidOptions> = wysiwygExtension;
    return {combined, wysiwyg};
}
