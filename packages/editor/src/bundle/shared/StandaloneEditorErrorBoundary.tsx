import {
    type ComponentPropsWithRef,
    type MouseEvent,
    type ReactNode,
    useCallback,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';

import {Alert, Card, ClipboardButton, Flex, Text, TextArea} from '@gravity-ui/uikit';
import {ErrorBoundary} from 'react-error-boundary';

import type {CommonEditor} from 'src/common';
import {i18n} from 'src/i18n/bundle';
import {type Logger2, globalLogger} from 'src/logger';
import type {ToolbarsPreset} from 'src/modules/toolbars/types';
import {VERSION} from 'src/version';

import {cnEditorComponent} from '../editor-classname';

type RecoveryProps = {
    editor: Pick<CommonEditor, 'getValue'>;
    logger: Logger2.ILogger;
    qa: string;
};

/** @internal */
export function StandaloneEditorErrorBoundary({
    children,
    containerProps,
    announcer,
    toolbarsPreset,
    ...props
}: RecoveryProps & {
    children: ReactNode;
    containerProps: Pick<ComponentPropsWithRef<'div'>, 'ref' | 'className' | 'tabIndex'> & {
        'data-qa'?: string;
    };
    announcer?: ReactNode;
    toolbarsPreset?: ToolbarsPreset;
}) {
    const [recovering, setRecovering] = useState(false);
    const focused = useRef<Element | null>(null);

    return (
        <>
            <div
                {...containerProps}
                onFocusCapture={(event) => {
                    focused.current = event.target;
                }}
                onBlurCapture={() => {
                    focused.current = null;
                }}
            >
                <ErrorBoundary
                    resetKeys={[props.editor, toolbarsPreset]}
                    onError={(error) => {
                        setRecovering(true);
                        globalLogger.error(error);
                        props.logger.error(error);
                    }}
                    onResetKeysChange={() => setRecovering(false)}
                    fallbackRender={({error}) => (
                        <Recovery
                            {...props}
                            error={error}
                            focusOnMount={
                                !recovering &&
                                focused.current?.ownerDocument.activeElement === focused.current
                            }
                        />
                    )}
                >
                    {children}
                </ErrorBoundary>
            </div>
            {!recovering && announcer}
        </>
    );
}

function Recovery({
    editor,
    logger,
    qa,
    error,
    focusOnMount,
}: RecoveryProps & {error: unknown; focusOnMount?: boolean}) {
    const [failure, setFailure] = useState<{markup?: string}>();
    const pendingCopy = useRef<string>();
    const panelRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const panel = panelRef.current;
        if (!focusOnMount || !panel) return;
        const {activeElement, body} = panel.ownerDocument;
        if (activeElement === body || activeElement === panel.parentElement) {
            panel.querySelector('button')?.focus();
        }
    }, [focusOnMount]);

    const focusRecoveredText = useCallback((control: HTMLTextAreaElement | null) => {
        if (control && panelRef.current?.contains(control.ownerDocument.activeElement)) {
            control.focus();
            control.select();
        }
    }, []);

    const errorInfo = [
        `@gravity-ui/markdown-editor ${VERSION}`,
        `Render error:\n${getErrorDetails(error)}`,
    ].join('\n\n');
    const prepareCopy = (event: MouseEvent<HTMLButtonElement>) => {
        if (pendingCopy.current !== undefined) {
            event.stopPropagation();
            return;
        }
        try {
            pendingCopy.current = editor.getValue();
            setFailure(undefined);
        } catch (exportError) {
            // Stop ClipboardButton before it copies if Markdown export fails.
            event.stopPropagation();
            setFailure({});
            logger.error(exportError);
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
            qa={qa}
            ref={panelRef}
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
                            text={() => pendingCopy.current ?? ''}
                            view="normal"
                            className={cnEditorComponent('recovery-action')}
                            onClickCapture={prepareCopy}
                            onCopy={(markup, copied) => {
                                pendingCopy.current = undefined;
                                setFailure(copied ? undefined : {markup});
                            }}
                            aria-label={i18n('recover-markdown')}
                            qa="g-md-recover-markdown"
                        >
                            <span className={cnEditorComponent('recovery-action-label')}>
                                {i18n('recover-markdown')}
                            </span>
                        </ClipboardButton>
                    </Alert.Actions>
                }
            />
            <details>
                <summary>{i18n('recovery-error-details')}</summary>
                <pre className={cnEditorComponent('recovery-diagnostic')}>{errorInfo}</pre>
                <ClipboardButton
                    text={errorInfo}
                    view="flat"
                    className={cnEditorComponent('recovery-action')}
                    aria-label={i18n('recovery-copy-error-info')}
                    qa="g-md-copy-error-info"
                >
                    <span className={cnEditorComponent('recovery-action-label')}>
                        {i18n('recovery-copy-error-info')}
                    </span>
                </ClipboardButton>
            </details>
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
