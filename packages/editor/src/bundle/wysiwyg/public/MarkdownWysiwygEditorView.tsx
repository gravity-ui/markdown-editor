import {forwardRef, useMemo} from 'react';

import {ToolbarName} from 'src/modules/toolbars/constants';
import {wysiwygToolbarsPresets} from 'src/modules/toolbars/wysiwyg/presets';

import type {MarkdownEditorViewProps} from '../../MarkdownEditorView';
import {WysiwygEditorView} from '../../WysiwygEditorView';
import {cnEditorComponent} from '../../editor-classname';
import type {SettingItems} from '../../settings';
import {SettingsLayout} from '../../settings/SettingsLayout';
import {ModeEditorProvider} from '../../shared/ModeEditorProvider';
import {StandaloneEditorErrorBoundary} from '../../shared/StandaloneEditorErrorBoundary';
import {TabFocusModeAnnouncer} from '../../shared/TabFocusModeAnnouncer';
import {useStandaloneEditorView} from '../../shared/useStandaloneEditorView';
import type {WToolbarData} from '../../toolbar/types';
import {createToolbarConfig} from '../../toolbar/utils/createToolbarConfig';
import {flattenPreset} from '../../toolbar/utils/flattenPreset';
import type {WysiwygContenteditableAttributes} from '../../types';
import {type WysiwygEditorBinding, getWysiwygBinding} from '../binding';
import {useContextualToolbars} from '../useContextualToolbars';

import {useMarkdownWysiwygEditorContext} from './context';
import type {MarkdownWysiwygEditorInstance} from './types';

import '../../../styles/styles.scss';
import '../../MarkdownEditorView.scss';

const b = cnEditorComponent;

const wysiwygSettings = ['toolbar', 'tab-focus'] satisfies SettingItems[];
type WysiwygSetting = (typeof wysiwygSettings)[number];

export type MarkdownWysiwygEditorViewProps = Pick<
    MarkdownEditorViewProps,
    'autofocus' | 'className' | 'qa' | 'stickyToolbar' | 'toolbarsPreset'
> & {
    /** Original instance from useMarkdownWysiwygEditor, without copying. Uses its context by default. */
    editor?: MarkdownWysiwygEditorInstance;
    /** Settings to show. Defaults to all available settings. */
    settingsVisible?: boolean | WysiwygSetting[];
    /** Extra attributes for the editable element. Unset by default. */
    contenteditableAttributes?: WysiwygContenteditableAttributes;
};

export const MarkdownWysiwygEditorView = forwardRef<HTMLDivElement, MarkdownWysiwygEditorViewProps>(
    function MarkdownWysiwygEditorView(props, ref) {
        const context = useMarkdownWysiwygEditorContext();
        const editor = props.editor ?? context;
        if (!editor) {
            throw new Error(
                '[MarkdownWysiwygEditorView]: an instance of the editor must be passed through the props or context',
            );
        }
        const binding = getWysiwygBinding(editor);
        const mounted = useStandaloneEditorView(binding);

        const {className, qa, settingsVisible = true} = props;
        const settings = settingsVisible === true ? wysiwygSettings : settingsVisible;
        const areSettingsVisible = Boolean(settings && settings.length);

        return (
            <ModeEditorProvider wysiwyg={editor}>
                <StandaloneEditorErrorBoundary
                    editor={editor}
                    logger={binding.logger}
                    qa="g-md-wysiwyg-error"
                    toolbarsPreset={props.toolbarsPreset}
                    containerProps={{
                        ref,
                        'data-qa': qa,
                        className: b({settings: areSettingsVisible}, [className]),
                    }}
                    announcer={
                        binding.tabFocusModeEnabled && <TabFocusModeAnnouncer editor={editor} />
                    }
                >
                    {mounted && (
                        <EditorContent
                            {...props}
                            binding={binding}
                            settings={settings}
                            settingsVisible={areSettingsVisible}
                        />
                    )}
                </StandaloneEditorErrorBoundary>
            </ModeEditorProvider>
        );
    },
);

function EditorContent({
    binding,
    autofocus,
    stickyToolbar,
    toolbarsPreset,
    contenteditableAttributes,
    settingsVisible,
    settings,
}: MarkdownWysiwygEditorViewProps & {
    binding: WysiwygEditorBinding;
    settings: false | WysiwygSetting[];
    settingsVisible: boolean;
}) {
    useContextualToolbars(binding, true, toolbarsPreset);
    const {toolbarConfig, hiddenActionsConfig} = useMemo(() => {
        const preset = toolbarsPreset ?? wysiwygToolbarsPresets[binding.preset];
        return {
            toolbarConfig: createToolbarConfig<WToolbarData>(
                'wysiwyg',
                preset,
                ToolbarName.wysiwygMain,
            ),
            hiddenActionsConfig: flattenPreset(
                createToolbarConfig<WToolbarData>('wysiwyg', preset, ToolbarName.wysiwygHidden),
            ),
        };
    }, [binding, toolbarsPreset]);
    const settingsProps = {
        mode: 'wysiwyg' as const,
        toolbarVisibility: binding.toolbarVisible,
        onToolbarVisibilityChange: (visible: boolean) => binding.changeToolbarVisibility({visible}),
        tabFocusMode: binding.tabFocusModeEnabled ? binding.tabFocusMode : undefined,
        onTabFocusModeChange: binding.setTabFocusMode,
        showPreview: false,
        stickyToolbar,
    };

    return (
        <div className={b('editor-wrapper')} data-qa="g-md-editor-mode" data-mode="wysiwyg">
            <WysiwygEditorView
                editor={binding}
                autofocus={autofocus}
                contenteditableAttributes={contenteditableAttributes}
                settingsVisible={settingsVisible}
                toolbarConfig={toolbarConfig}
                toolbarVisible={binding.toolbarVisible}
                hiddenActionsConfig={hiddenActionsConfig}
                className={b('editor', {mode: 'wysiwyg'})}
                toolbarClassName={b('toolbar')}
                stickyToolbar={stickyToolbar}
                toolbarDisplay={binding.mobile ? 'scroll' : 'shrink'}
            >
                <SettingsLayout
                    {...settingsProps}
                    settingsVisible={binding.toolbarVisible && settings}
                />
            </WysiwygEditorView>
            <SettingsLayout
                {...settingsProps}
                settingsVisible={!binding.toolbarVisible && settings}
            />
        </div>
    );
}
