import {ToolbarName} from 'src/common/toolbars/constants';
import {createToolbarConfig as buildToolbarConfig} from 'src/common/toolbars/createToolbarConfig';
import {flattenPreset} from 'src/common/toolbars/flattenPreset';
import type {ToolbarsPreset} from 'src/common/toolbars/types';
import type {MToolbarData} from 'src/markup/toolbars/types';
import type {WToolbarData} from 'src/wysiwyg/toolbars/types';

import type {MarkdownEditorPreset} from '../preset-base-types';

import {commonmark, defaultPreset, full, yfm, zero} from './presets';

const defaultPresets: Record<MarkdownEditorPreset, ToolbarsPreset> = {
    zero,
    commonmark,
    default: defaultPreset,
    yfm,
    full,
};

export const createToolbarConfig = <T extends WToolbarData | MToolbarData>(
    editorType: 'wysiwyg' | 'markup',
    toolbarPreset: ToolbarsPreset | MarkdownEditorPreset,
    toolbarName: string,
): T => {
    const preset =
        typeof toolbarPreset === 'string'
            ? defaultPresets[toolbarPreset] || defaultPresets.default
            : toolbarPreset;
    return buildToolbarConfig<T>(editorType, preset, toolbarName);
};

interface GetToolbarsConfigsArgs {
    toolbarsPreset?: ToolbarsPreset;
    preset: MarkdownEditorPreset;
}
export const getToolbarsConfigs = ({toolbarsPreset, preset}: GetToolbarsConfigsArgs) => {
    const source = toolbarsPreset ?? preset;

    return {
        wysiwygToolbarConfig: createToolbarConfig<WToolbarData>(
            'wysiwyg',
            source,
            ToolbarName.wysiwygMain,
        ),
        markupToolbarConfig: createToolbarConfig<MToolbarData>(
            'markup',
            source,
            ToolbarName.markupMain,
        ),
        wysiwygHiddenActionsConfig: flattenPreset(
            createToolbarConfig<WToolbarData>('wysiwyg', source, ToolbarName.wysiwygHidden),
        ),
        markupHiddenActionsConfig: flattenPreset(
            createToolbarConfig<MToolbarData>('markup', source, ToolbarName.markupHidden),
        ),
    };
};
