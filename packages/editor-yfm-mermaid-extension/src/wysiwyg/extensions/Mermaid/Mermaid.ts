import type {Action, ExtensionAuto} from '@gravity-ui/markdown-editor/wysiwyg/core';
import type {MermaidConfig} from 'mermaid' with {'resolution-mode': 'import'};

import {WMermaidNodeView} from './MermaidNodeView/MermaidNodeView';
import {MermaidSpecs} from './MermaidSpecs/MermaidSpecs';
import {mermaidNodeName} from './MermaidSpecs/const';
import {addMermaid} from './actions';
import {MermaidAction} from './const';

export type MermaidOptions = {
    /** Loads the Mermaid runtime when a diagram view is created. Required. */
    loadRuntimeScript: () => void;
    /** Saves edits automatically by default, after 500 ms. */
    autoSave?: {
        /** Enables automatic saving. Set to false to use the Save button. */
        enabled: boolean;
        /** Time in milliseconds after the last edit before saving. Defaults to 500. */
        delay?: number;
    };
    /** Overrides the Mermaid theme for each UIKit theme. Defaults to the runtime theme. */
    theme?: {
        /** Theme to use in dark mode. Required when overriding the theme. */
        dark: MermaidConfig['theme'];
        /** Theme to use in light mode. Required when overriding the theme. */
        light: MermaidConfig['theme'];
    };
};

export const Mermaid: ExtensionAuto<MermaidOptions> = (builder, options) => {
    builder
        .use(MermaidSpecs, {})
        .addNodeView(
            mermaidNodeName,
            () => (node, view, getPos) => new WMermaidNodeView(node, view, getPos, options),
        );

    builder.addAction(MermaidAction, () => addMermaid);
};

declare global {
    namespace WysiwygEditor {
        interface Actions {
            [MermaidAction]: Action;
        }
    }
    interface Window {
        mermaidJsonp: Function[];
    }
}
