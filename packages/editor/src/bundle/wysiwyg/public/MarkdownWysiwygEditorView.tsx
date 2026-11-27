import {type MouseEvent, forwardRef, useLayoutEffect, useMemo, useRef, useState} from 'react';

import {Alert, Card, ClipboardButton, Flex, Text, TextArea} from '@gravity-ui/uikit';
import {ErrorBoundary} from 'react-error-boundary';
import {useUpdate} from 'react-use';

import type {MarkdownEditorViewProps} from 'src/bundle/MarkdownEditorView';
import {WysiwygEditorView} from 'src/bundle/WysiwygEditorView';
import {cnEditorComponent} from 'src/bundle/editor-classname';
import {SettingsLayout} from 'src/bundle/settings/SettingsLayout';
import type {WToolbarData} from 'src/bundle/toolbar/types';
import {createToolbarConfig} from 'src/bundle/toolbar/utils/createToolbarConfig';
import {flattenPreset} from 'src/bundle/toolbar/utils/flattenPreset';
import type {WysiwygContenteditableAttributes} from 'src/bundle/types';
import {type WysiwygEditorBinding, getWysiwygBinding} from 'src/bundle/wysiwyg/binding';
import {
    MarkdownWysiwygEditorProvider,
    useMarkdownWysiwygEditorContext,
} from 'src/bundle/wysiwyg/public/context';
import type {MarkdownWysiwygEditorInstance} from 'src/bundle/wysiwyg/public/types';
import {useContextualToolbars} from 'src/bundle/wysiwyg/useContextualToolbars';
import {i18n} from 'src/i18n/bundle';
import {globalLogger} from 'src/logger';
import {ToolbarName} from 'src/modules/toolbars/constants';
import {wysiwygToolbarsPresets} from 'src/modules/toolbars/wysiwyg/presets';
import {VERSION} from 'src/version';

import '../../../styles/styles.scss';
import '../../MarkdownEditorView.scss';

const b = cnEditorComponent;

export type MarkdownWysiwygEditorViewProps = Pick<
    MarkdownEditorViewProps,
    'autofocus' | 'className' | 'qa' | 'stickyToolbar' | 'toolbarsPreset'
> & {
    /** Original instance from useMarkdownWysiwygEditor, without copying. Uses its context by default. */
    editor?: MarkdownWysiwygEditorInstance;
    /** Settings to show. Defaults to the toolbar visibility control. */
    settingsVisible?: boolean | 'toolbar'[];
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
        const [mounted, setMounted] = useState<WysiwygEditorBinding | null>(null);
        const rerender = useUpdate();

        useLayoutEffect(() => {
            const detach = binding.attachView();
            setMounted(binding);
            binding.on('rerender', rerender);
            return () => {
                binding.off('rerender', rerender);
                detach();
            };
        }, [binding, rerender]);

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
                    {mounted === binding && (
                        <ErrorBoundary
                            resetKeys={[props.toolbarsPreset]}
                            onError={(error) => {
                                globalLogger.error(error);
                                binding.logger.error(error);
                            }}
                            fallbackRender={({error}) => (
                                <Recovery binding={binding} error={error} />
                            )}
                        >
                            <EditorContent {...props} binding={binding} />
                        </ErrorBoundary>
                    )}
                </div>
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
    const settings = settingsVisible === true ? ['toolbar' as const] : settingsVisible;
    const areSettingsVisible = Array.isArray(settings) && settings.length > 0;
    const settingsProps = {
        mode: 'wysiwyg' as const,
        toolbarVisibility: binding.toolbarVisible,
        onToolbarVisibilityChange: (visible: boolean) => binding.changeToolbarVisibility({visible}),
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

function Recovery({binding, error}: {binding: WysiwygEditorBinding; error: unknown}) {
    const [failure, setFailure] = useState<{markup?: string}>();
    const markupToCopy = useRef('');
    const errorInfo = [
        `@gravity-ui/markdown-editor ${VERSION}`,
        `Render error:\n${getErrorDetails(error)}`,
    ].join('\n\n');
    const prepareCopy = (event: MouseEvent<HTMLButtonElement>) => {
        try {
            markupToCopy.current = binding.api.getValue();
            setFailure(undefined);
        } catch (exportError) {
            // Stop ClipboardButton before it copies if Markdown export fails.
            event.stopPropagation();
            setFailure({});
            binding.logger.error(exportError);
            globalLogger.error(exportError);
        }
    };

    return (
        <Flex
            direction="column"
            gap={3}
            width="100%"
            minWidth={0}
            overflow="auto"
            spacing={{p: 3}}
            qa="g-md-wysiwyg-error"
        >
            <Alert
                theme="danger"
                title={i18n('recovery-title')}
                message={
                    <Flex direction="column" gap={2}>
                        <Text role="alert">{i18n('recovery-description')}</Text>
                        {failure && (
                            <Text role="alert" data-qa="g-md-recovery-error">
                                {i18n(
                                    failure.markup === undefined
                                        ? 'recovery-error'
                                        : 'recovery-copy-error',
                                )}
                            </Text>
                        )}
                    </Flex>
                }
                actions={
                    <Alert.Actions>
                        <ClipboardButton
                            text={() => markupToCopy.current}
                            view="normal"
                            className={b('recovery-action')}
                            onClickCapture={prepareCopy}
                            onCopy={(markup, copied) => setFailure(copied ? undefined : {markup})}
                            aria-label={i18n('recover-markdown')}
                            qa="g-md-recover-markdown"
                        >
                            <span className={b('recovery-action-label')}>
                                {i18n('recover-markdown')}
                            </span>
                        </ClipboardButton>
                        <ClipboardButton
                            text={errorInfo}
                            view="flat"
                            className={b('recovery-action')}
                            aria-label={i18n('recovery-copy-error-info')}
                            qa="g-md-copy-error-info"
                        >
                            <span className={b('recovery-action-label')}>
                                {i18n('recovery-copy-error-info')}
                            </span>
                        </ClipboardButton>
                    </Alert.Actions>
                }
            />
            {failure?.markup !== undefined && (
                <Card view="outlined">
                    <Flex direction="column" gap={3} spacing={{p: 4}}>
                        <Text variant="subheader-2">{i18n('recovered-markdown')}</Text>
                        <TextArea
                            value={failure.markup}
                            readOnly
                            minRows={8}
                            maxRows={16}
                            controlRef={focusRecoveredText}
                            controlProps={{'aria-label': i18n('recovered-markdown')}}
                            qa="g-md-recovered-markdown"
                        />
                        <Text color="secondary">{i18n('recovery-hint')}</Text>
                    </Flex>
                </Card>
            )}
        </Flex>
    );
}

function getErrorDetails(error: unknown) {
    return error instanceof Error
        ? error.stack || `${error.name}: ${error.message}`
        : String(error);
}

function focusRecoveredText(control: HTMLTextAreaElement | null) {
    control?.focus();
    control?.select();
}
