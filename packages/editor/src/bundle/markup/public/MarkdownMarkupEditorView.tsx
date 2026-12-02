import {
    type RefObject,
    forwardRef,
    useCallback,
    useImperativeHandle,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import {ErrorBoundary} from 'react-error-boundary';

import {globalLogger} from 'src/logger';
import {ToolbarName} from 'src/modules/toolbars/constants';
import {markupToolbarsPresets} from 'src/modules/toolbars/markup/presets';

import {HorizontalDrag} from '../../HorizontalDrag';
import type {MarkdownEditorViewProps} from '../../MarkdownEditorView';
import {MarkupEditorView} from '../../MarkupEditorView';
import {SplitModeView} from '../../SplitModeView';
import {cnEditorComponent} from '../../editor-classname';
import {SettingsLayout} from '../../settings/SettingsLayout';
import {ModeEditorProvider} from '../../shared/ModeEditorProvider';
import {StandaloneEditorErrorBoundary} from '../../shared/StandaloneEditorErrorBoundary';
import {TabFocusModeAnnouncer} from '../../shared/TabFocusModeAnnouncer';
import {useStandaloneEditorView} from '../../shared/useStandaloneEditorView';
import type {MToolbarData} from '../../toolbar/types';
import {createToolbarConfig} from '../../toolbar/utils/createToolbarConfig';
import {flattenPreset} from '../../toolbar/utils/flattenPreset';
import type {MarkupContenteditableAttributes} from '../../types';
import {type MarkupEditorBinding, getMarkupBinding} from '../binding';
import {MarkupPreviewContent} from '../preview/MarkupPreviewContent';
import {usePreviewShortcut, usePreviewSubmit} from '../preview/hooks';

import {useMarkdownMarkupEditorContext} from './context';
import type {MarkdownMarkupEditorInstance} from './types';

import '../../../styles/styles.scss';
import '../../MarkdownEditorView.scss';

const b = cnEditorComponent;
const markupSettings = ['toolbar', 'split', 'tab-focus'] as const;
type MarkupSetting = (typeof markupSettings)[number];

export type MarkdownMarkupEditorViewProps = Pick<
    MarkdownEditorViewProps,
    | 'autofocus'
    | 'className'
    | 'qa'
    | 'stickyToolbar'
    | 'toolbarsPreset'
    | 'enableSubmitInPreview'
    | 'hidePreviewAfterSubmit'
> & {
    /** Original markup editor instance. Uses its context by default. */
    editor?: MarkdownMarkupEditorInstance;
    /** Settings to show. Defaults to all available settings. */
    settingsVisible?: boolean | MarkupSetting[];
    /** Extra attributes for the editable element. Unset by default. */
    contenteditableAttributes?: MarkupContenteditableAttributes;
};

export const MarkdownMarkupEditorView = forwardRef<HTMLDivElement, MarkdownMarkupEditorViewProps>(
    function MarkdownMarkupEditorView(props, ref) {
        const context = useMarkdownMarkupEditorContext();
        const editor = props.editor ?? context;
        if (!editor) {
            throw new Error(
                '[MarkdownMarkupEditorView]: an instance of the editor must be passed through the props or context',
            );
        }
        const binding = getMarkupBinding(editor);
        const mounted = useStandaloneEditorView(binding);
        const wrapperRef = useRef<HTMLDivElement>(null);
        useImperativeHandle(ref, () => wrapperRef.current as HTMLDivElement, []);

        const {className, qa, settingsVisible = true} = props;
        const settings = (settingsVisible === true ? markupSettings : settingsVisible || []).filter(
            (item) => {
                if (item === 'toolbar') return !binding.previewVisible;
                if (item === 'split') return Boolean(binding.splitMode);
                return settingsVisible !== true || binding.tabFocusModeEnabled;
            },
        );

        return (
            <ModeEditorProvider markup={editor}>
                <StandaloneEditorErrorBoundary
                    editor={editor}
                    logger={binding.logger}
                    qa="g-md-markup-error"
                    toolbarsPreset={props.toolbarsPreset}
                    containerProps={{
                        ref: wrapperRef,
                        'data-qa': qa,
                        className: b(
                            {
                                settings: Boolean(settings.length),
                                split: binding.splitModeEnabled && binding.splitMode,
                            },
                            [className],
                        ),
                        tabIndex: -1,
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
                            wrapperRef={wrapperRef}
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
    enableSubmitInPreview,
    hidePreviewAfterSubmit,
    settings,
    wrapperRef,
}: MarkdownMarkupEditorViewProps & {
    binding: MarkupEditorBinding;
    settings: MarkupSetting[];
    wrapperRef: RefObject<HTMLDivElement>;
}) {
    const editorRef = useRef<HTMLDivElement>(null);
    const splitRef = useRef<HTMLDivElement | null>(null);
    const focusedInSplit = useRef<Element | null>(null);
    const setSplitRef = useCallback((element: HTMLDivElement | null) => {
        if (!element && focusedInSplit.current !== splitRef.current?.ownerDocument.activeElement) {
            focusedInSplit.current = null;
        }
        splitRef.current = element;
    }, []);
    const focusAfterPreviewError = useRef(false);
    const [previewAttempt, setPreviewAttempt] = useState(0);
    const {toolbarConfig, hiddenActionsConfig} = useMemo(() => {
        const preset = toolbarsPreset ?? markupToolbarsPresets[binding.preset];
        return {
            toolbarConfig: createToolbarConfig<MToolbarData>(
                'markup',
                preset,
                ToolbarName.markupMain,
            ),
            hiddenActionsConfig: flattenPreset(
                createToolbarConfig<MToolbarData>('markup', preset, ToolbarName.markupHidden),
            ),
        };
    }, [binding, toolbarsPreset]);
    const showPreview = binding.previewVisible;
    const splitModeEnabled = binding.splitModeEnabled;
    const canRenderPreview = Boolean(binding.renderPreview && !splitModeEnabled);
    usePreviewShortcut(binding, canRenderPreview);
    usePreviewSubmit(binding, wrapperRef, {enableSubmitInPreview, hidePreviewAfterSubmit});
    useLayoutEffect(() => {
        if (!showPreview && !splitModeEnabled) {
            const wrapper = wrapperRef.current;
            const active = wrapper?.ownerDocument.activeElement;
            if (
                focusAfterPreviewError.current &&
                wrapper &&
                (active === wrapper || active === wrapper.ownerDocument.body)
            ) {
                binding.focus();
            }
            focusAfterPreviewError.current = false;
            focusedInSplit.current = null;
        }
    }, [binding, showPreview, splitModeEnabled, wrapperRef]);

    const preview = (
        <ErrorBoundary
            key={previewAttempt}
            fallbackRender={() => null}
            onError={(error) => {
                globalLogger.error(error);
                binding.logger.error(error);
                if (showPreview) {
                    binding.changePreviewVisible(false);
                    focusAfterPreviewError.current = !binding.previewVisible;
                    if (binding.previewVisible) setPreviewAttempt((attempt) => attempt + 1);
                } else {
                    focusAfterPreviewError.current = Boolean(focusedInSplit.current);
                    binding.changeSplitModeEnabled({splitModeEnabled: false});
                }
            }}
        >
            {showPreview ? (
                <div className={b('preview-wrapper')}>
                    <MarkupPreviewContent editor={binding} mode="preview" />
                </div>
            ) : (
                <SplitModeView
                    editor={binding}
                    ref={setSplitRef}
                    onFocusCapture={(event) => {
                        focusedInSplit.current = event.target;
                    }}
                />
            )}
        </ErrorBoundary>
    );

    const settingsProps = {
        mode: 'markup' as const,
        toolbarVisibility: binding.toolbarVisible && !showPreview,
        onToolbarVisibilityChange: (visible: boolean) => binding.changeToolbarVisibility({visible}),
        tabFocusMode: binding.tabFocusModeEnabled ? binding.tabFocusMode : undefined,
        onTabFocusModeChange: binding.setTabFocusMode,
        onSplitModeChange: (enabled: boolean) =>
            binding.changeSplitModeEnabled({splitModeEnabled: enabled}),
        onShowPreviewChange: (visible: boolean) => binding.changePreviewVisible(visible),
        renderPreviewButton: canRenderPreview,
        showPreview,
        splitMode: binding.splitMode,
        splitModeEnabled,
        settingsVisible: settings.length > 0 && settings,
        stickyToolbar,
    };

    return (
        <>
            <div
                ref={editorRef}
                className={b('editor-wrapper')}
                data-qa="g-md-editor-mode"
                data-mode="markup"
            >
                {showPreview ? (
                    preview
                ) : (
                    <MarkupEditorView
                        editor={binding}
                        autofocus={autofocus && !focusAfterPreviewError.current}
                        contenteditableAttributes={contenteditableAttributes}
                        settingsVisible={Boolean(settings.length) || canRenderPreview}
                        toolbarConfig={toolbarConfig}
                        toolbarVisible={binding.toolbarVisible}
                        splitModeEnabled={splitModeEnabled}
                        hiddenActionsConfig={hiddenActionsConfig}
                        className={b('editor', {mode: 'markup'})}
                        toolbarClassName={b('toolbar')}
                        stickyToolbar={stickyToolbar}
                        toolbarDisplay={binding.mobile ? 'scroll' : 'shrink'}
                    >
                        <SettingsLayout {...settingsProps} />
                    </MarkupEditorView>
                )}
                {!settingsProps.toolbarVisibility && <SettingsLayout {...settingsProps} />}
            </div>
            {splitModeEnabled && binding.splitMode && (
                <>
                    {binding.splitMode === 'horizontal' ? (
                        <HorizontalDrag
                            editor={binding}
                            isMounted
                            leftElRef={editorRef}
                            rightElRef={splitRef}
                            wrapperRef={wrapperRef}
                        />
                    ) : (
                        <div className={b('resizer')} />
                    )}
                    {preview}
                </>
            )}
        </>
    );
}
