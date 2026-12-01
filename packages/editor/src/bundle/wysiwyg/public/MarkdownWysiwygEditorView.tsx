import {forwardRef, useMemo} from 'react';

import {ToolbarName} from 'src/modules/toolbars/constants';
import {wysiwygToolbarsPresets} from 'src/modules/toolbars/wysiwyg/presets';

import type {MarkdownEditorViewProps} from '../../MarkdownEditorView';
import {WysiwygEditorView} from '../../WysiwygEditorView';
import {cnEditorComponent} from '../../editor-classname';
import {SettingsLayout} from '../../settings/SettingsLayout';
import {StandaloneEditorErrorBoundary} from '../../shared/StandaloneEditorErrorBoundary';
import {TabFocusModeAnnouncer} from '../../shared/TabFocusModeAnnouncer';
import {useStandaloneEditorView} from '../../shared/useStandaloneEditorView';
import type {WToolbarData} from '../../toolbar/types';
import {createToolbarConfig} from '../../toolbar/utils/createToolbarConfig';
import {flattenPreset} from '../../toolbar/utils/flattenPreset';
import type {WysiwygContenteditableAttributes} from '../../types';
import {type WysiwygEditorBinding, getWysiwygBinding} from '../binding';
import {useContextualToolbars} from '../useContextualToolbars';

import {MarkdownWysiwygEditorProvider, useMarkdownWysiwygEditorContext} from './context';
import type {MarkdownWysiwygEditorInstance} from './types';

import '../../../styles/styles.scss';
import '../../MarkdownEditorView.scss';

const b = cnEditorComponent;

export type MarkdownWysiwygEditorViewProps = Pick<
    MarkdownEditorViewProps,
    'autofocus' | 'className' | 'qa' | 'stickyToolbar' | 'toolbarsPreset'
> & {
    /** Original instance from useMarkdownWysiwygEditor, without copying. Uses its context by default. */
    editor?: MarkdownWysiwygEditorInstance;
    /** Settings to show. Defaults to all available settings. */
    settingsVisible?: boolean | ('toolbar' | 'tab-focus')[];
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
        const areSettingsVisible =
            settingsVisible === true ||
            (Array.isArray(settingsVisible) && settingsVisible.length > 0);

        return (
            <MarkdownWysiwygEditorProvider value={editor}>
                <div
                    ref={ref}
                    data-qa={qa}
                    className={b({settings: areSettingsVisible}, [className])}
                >
                    {mounted && (
                        <StandaloneEditorErrorBoundary
                            editor={editor}
                            logger={binding.logger}
                            qa="g-md-wysiwyg-error"
                            toolbarsPreset={props.toolbarsPreset}
                        >
                            <EditorContent {...props} binding={binding} />
                        </StandaloneEditorErrorBoundary>
                    )}
                </div>
                {binding.tabFocusModeEnabled && <TabFocusModeAnnouncer editor={editor} />}
            </MarkdownWysiwygEditorProvider>
        );
    },
);

function EditorContent({
    binding,
    autofocus,
    stickyToolbar,
    toolbarsPreset,
    contenteditableAttributes,
    settingsVisible = true,
}: MarkdownWysiwygEditorViewProps & {binding: WysiwygEditorBinding}) {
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
    const settings: MarkdownWysiwygEditorViewProps['settingsVisible'] =
        settingsVisible === true ? ['toolbar', 'tab-focus'] : settingsVisible;
    const areSettingsVisible = Array.isArray(settings) && settings.length > 0;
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
                settingsVisible={areSettingsVisible}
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
