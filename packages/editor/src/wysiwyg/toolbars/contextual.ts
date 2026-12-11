import type {MarkdownEditorPreset} from 'src/bundle/preset-base-types';
import {ToolbarDataType} from 'src/common/toolbar/types';
import {ToolbarName} from 'src/common/toolbars/constants';
import {createToolbarConfig} from 'src/common/toolbars/createToolbarConfig';
import {flattenPreset} from 'src/common/toolbars/flattenPreset';
import type {ToolbarsPreset} from 'src/common/toolbars/types';
import type {ContextualToolbarsConfig} from 'src/wysiwyg/extensions/behavior/ContextualToolbars';

import {wysiwygToolbarsPresets} from './presets';
import type {WToolbarData, WToolbarItemData} from './types';

export const createSelectionToolbarConfig = (
    preset: ToolbarsPreset | MarkdownEditorPreset,
): WToolbarData =>
    createToolbarConfig<WToolbarData>(
        'wysiwyg',
        resolvePreset(preset),
        ToolbarName.wysiwygSelection,
    ).map((group) =>
        group.map((item) =>
            item.type === ToolbarDataType.ReactComponent
                ? {...item, props: {disablePortal: true, ...item.props}}
                : item,
        ),
    );

export const createSlashToolbarConfig = (
    preset: ToolbarsPreset | MarkdownEditorPreset,
): WToolbarItemData[] =>
    flattenPreset(
        createToolbarConfig<WToolbarData>(
            'wysiwyg',
            resolvePreset(preset),
            ToolbarName.wysiwygSlash,
        ),
    ).filter(
        (item) =>
            'type' in item &&
            item.type === ToolbarDataType.SingleButton &&
            typeof item.exec === 'function' &&
            typeof item.isEnable === 'function',
    );

export const getContextualToolbarsConfig = (preset?: ToolbarsPreset): ContextualToolbarsConfig => ({
    selection: preset?.orders[ToolbarName.wysiwygSelection]
        ? createSelectionToolbarConfig(preset)
        : undefined,
    slash: preset?.orders[ToolbarName.wysiwygSlash] ? createSlashToolbarConfig(preset) : undefined,
});

function resolvePreset(preset: ToolbarsPreset | MarkdownEditorPreset): ToolbarsPreset {
    return typeof preset === 'string'
        ? (wysiwygToolbarsPresets[preset] ?? wysiwygToolbarsPresets.default)
        : preset;
}
