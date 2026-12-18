import {type ReactNode, useEffect, useMemo, useRef, useState} from 'react';

import {getStyles} from '@diplodoc/html-extension';
import type {IHTMLIFrameElementConfig} from '@diplodoc/html-extension/runtime';
import {Code, TrashBin} from '@gravity-ui/icons';
import {useAutoSave} from '@gravity-ui/markdown-editor/_/common/react-utils/hooks.js';
import {SharedStateKey} from '@gravity-ui/markdown-editor/_/wysiwyg/extensions/behavior/SharedState/utils.js';
import {useSharedEditingState} from '@gravity-ui/markdown-editor/_/wysiwyg/react-utils/hooks/useSharedEditingState.js';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {removeNode} from '@gravity-ui/markdown-editor/wysiwyg/utils';
import {Button, Icon, SegmentedRadioGroup} from '@gravity-ui/uikit';

import {i18n} from '../../../../../i18n';
import type {YfmHtmlBlockOptions} from '../../YfmHtmlBlock';
import {YfmHtmlBlockConsts} from '../../YfmHtmlBlockSpecs/const';
import type {YfmHtmlBlockEntitySharedState} from '../../types';
import {STOP_EVENT_CLASSNAME, cnYfmHtmlBlockNodeView as b} from '../const';
import {
    type ElementSource,
    getElementSource,
    getPreviewCaret,
    matchElements,
} from '../sourceEditing';

import {ElementSourceEditor} from './ElementSourceEditor';

type ViewMode = 'editor' | 'code';

const HtmlBlockToolbar: React.FC<{
    mode: ViewMode;
    onModeChange: (mode: ViewMode) => void;
    onRemove: () => void;
    modeSwitchDisabled?: boolean;
    actions?: ReactNode;
}> = ({mode, onModeChange, onRemove, modeSwitchDisabled, actions}) => (
    <div className={b('header')}>
        <div className={`${b('toolbar')} ${STOP_EVENT_CLASSNAME}`}>
            <div className={b('block-title')}>
                <Icon data={Code} size={16} />
                <span>HTML</span>
            </div>
            <SegmentedRadioGroup<ViewMode>
                size="m"
                value={mode}
                onUpdate={onModeChange}
                aria-label={i18n('viewMode')}
            >
                <SegmentedRadioGroup.Option value="editor">
                    {i18n('visual')}
                </SegmentedRadioGroup.Option>
                <SegmentedRadioGroup.Option value="code" disabled={modeSwitchDisabled}>
                    {i18n('code')}
                </SegmentedRadioGroup.Option>
            </SegmentedRadioGroup>
            <div className={b('toolbar-actions')}>{actions}</div>
            <Button
                view="flat-danger"
                size="m"
                aria-label={i18n('remove')}
                title={i18n('remove')}
                onClick={onRemove}
            >
                <Icon data={TrashBin} size={16} />
            </Button>
        </div>
    </div>
);

interface ElementSelection {
    target: Element;
    source: ElementSource;
}

const YfmHtmlBlockPreview: React.FC<{
    html: string;
    sourceHtml: string;
    config?: IHTMLIFrameElementConfig;
    editing: boolean;
    onSelect: (selection: ElementSelection | null) => void;
}> = ({html, sourceHtml, config, editing, onSelect}) => {
    const [frameDocument, setFrameDocument] = useState<Document | null>(null);
    const styles = useRef<Record<string, string>>({});
    const classNames = useRef<string[]>([]);
    const [height, setHeight] = useState('100%');

    useEffect(() => {
        const body = frameDocument?.body;
        if (!body) return undefined;

        const nextClasses = config?.classNames ?? [];
        classNames.current.forEach((name) => {
            if (!nextClasses.includes(name)) body.classList.remove(name);
        });
        nextClasses.forEach((name) => body.classList.add(name));
        classNames.current = nextClasses;

        const nextStyles = {margin: '0', display: 'flow-root', ...config?.styles};
        Object.keys(styles.current).forEach((name) => {
            if (!(name in nextStyles)) body.style.removeProperty(name);
        });
        Object.entries(nextStyles).forEach(([name, value]) => body.style.setProperty(name, value));
        styles.current = nextStyles;

        const resize = () => {
            setHeight(
                `${Math.ceil(Math.max(body.scrollHeight, body.getBoundingClientRect().height))}px`,
            );
        };
        const observer = new ResizeObserver(resize);
        observer.observe(body);
        body.querySelectorAll('img').forEach((image) => observer.observe(image));
        resize();
        return () => observer.disconnect();
    }, [config, frameDocument]);

    useEffect(() => {
        if (!frameDocument) return undefined;
        const matching = editing ? null : matchElements(sourceHtml, frameDocument.body);
        const hover = frameDocument.createElement('style');
        if (matching) {
            hover.textContent = `
                body :hover:not(:has(:hover), svg *), body svg:hover {
                    cursor: pointer !important;
                    outline: 1px dashed #d9d9d9 !important;
                    outline-offset: -1px !important;
                }
            `;
            frameDocument.head.append(hover);
        }
        const onClick = (event: MouseEvent) => {
            event.preventDefault();
            if (!matching) return;
            const element = event.target as Element;
            const target = element.closest('svg') ?? element;
            const source = getElementSource(matching, target, getPreviewCaret(event));
            if (source) onSelect({target, source});
        };
        frameDocument.addEventListener('click', onClick, true);
        return () => {
            hover.remove();
            frameDocument.removeEventListener('click', onClick, true);
        };
    }, [editing, frameDocument, onSelect, sourceHtml]);

    return (
        <iframe
            style={{height}}
            onLoad={(event) => {
                setFrameDocument(event.currentTarget.contentDocument);
                onSelect(null);
            }}
            title={i18n('preview')}
            frameBorder={0}
            scrolling="no"
            className={b('content')}
            srcDoc={html}
        />
    );
};

const CodeEditMode: React.FC<{
    initialText: string;
    onSave: (v: string) => void;
    onCancel: () => void;
    onRemove: () => void;
    options: YfmHtmlBlockOptions;
}> = ({initialText, onSave, onCancel, onRemove, options: {autoSave}}) => {
    const {value, handleChange, handleManualSave, hasUnsavedChanges, isAutoSaveEnabled} =
        useAutoSave({initialValue: initialText || '\n', onSave, onClose: onCancel, autoSave});

    const inputRef = useRef<HTMLTextAreaElement>(null);
    const rows = value.split('\n').length;
    const lineNumbers = Array.from({length: rows + 2}, (_, index) => index + 1).join('\n');

    useEffect(() => {
        inputRef.current?.focus({preventScroll: true});
    }, []);

    const closeWithChanges = () => {
        if (hasUnsavedChanges) handleManualSave();
        else onCancel();
    };

    return (
        <div className={b('block')}>
            <HtmlBlockToolbar
                mode="code"
                onModeChange={(mode) => {
                    if (mode === 'editor') closeWithChanges();
                }}
                onRemove={onRemove}
                actions={
                    <>
                        <Button onClick={onCancel} view="flat">
                            {isAutoSaveEnabled ? i18n('close') : i18n('cancel')}
                        </Button>
                        <Button onClick={closeWithChanges} view="action">
                            {i18n('save')}
                        </Button>
                    </>
                }
            />
            <div className={b('body')}>
                <div className={b('code')}>
                    <div className={b('line-numbers')} aria-hidden="true">
                        {lineNumbers}
                    </div>
                    <div aria-hidden="true">::: html</div>
                    <textarea
                        ref={inputRef}
                        className={`${b('code-input')} ${STOP_EVENT_CLASSNAME}`}
                        aria-label="HTML"
                        value={value}
                        rows={rows}
                        wrap="off"
                        spellCheck={false}
                        autoCapitalize="off"
                        autoCorrect="off"
                        autoComplete="off"
                        onChange={(event) => handleChange(event.target.value)}
                    />
                    <div aria-hidden="true">:::</div>
                </div>
            </div>
        </div>
    );
};

export const YfmHtmlBlockView: React.FC<{
    getPos: () => number | undefined;
    node: Node;
    onChange: (attrs: {[YfmHtmlBlockConsts.NodeAttrs.srcdoc]: string}) => void;
    options: YfmHtmlBlockOptions;
    view: EditorView;
}> = ({onChange, node, getPos, view, options}) => {
    const {useConfig, sanitize, styles, baseTarget = '_parent', head: headContent = ''} = options;
    const entityId: string = node.attrs[YfmHtmlBlockConsts.NodeAttrs.EntityId];
    const entityKey = useMemo(
        () => SharedStateKey.define<YfmHtmlBlockEntitySharedState>({name: entityId}),
        [entityId],
    );

    const config = useConfig?.();

    const [editing, setEditing, unsetEditing] = useSharedEditingState(view, entityKey);
    const blockRef = useRef<HTMLDivElement>(null);
    const [selection, setSelection] = useState<ElementSelection | null>(null);
    const sourceHtml: string = node.attrs[YfmHtmlBlockConsts.NodeAttrs.srcdoc] ?? '';

    const onRemove = () => {
        const pos = getPos();
        if (pos === undefined) return;
        removeNode({
            node,
            pos,
            tr: view.state.tr,
            dispatch: view.dispatch,
        });
    };

    if (editing) {
        return (
            <CodeEditMode
                initialText={sourceHtml}
                onCancel={unsetEditing}
                onSave={(v) => {
                    onChange({[YfmHtmlBlockConsts.NodeAttrs.srcdoc]: v});
                }}
                onRemove={onRemove}
                options={options}
            />
        );
    }

    let additional = baseTarget ? `<base target="${baseTarget}">` : '';
    if (styles) {
        const stylesContent =
            typeof styles === 'string'
                ? `<link rel="stylesheet" href="${styles}" />`
                : `<style>${getStyles(styles)}</style>`;
        additional += stylesContent;
    }

    const head = `<head>${headContent || additional}</head>`;
    const body = `<body>${sourceHtml}</body>`;
    const html = `<!DOCTYPE html><html>${head}${body}</html>`;

    const sanitizeFunction = typeof sanitize === 'function' ? sanitize : sanitize?.body;

    const resultHtml = sanitizeFunction ? sanitizeFunction(html) : html;

    return (
        <div ref={blockRef} className={b('block')} tabIndex={-1}>
            <HtmlBlockToolbar
                mode="editor"
                onModeChange={(mode) => {
                    if (mode === 'code') setEditing();
                }}
                onRemove={onRemove}
                modeSwitchDisabled={Boolean(selection)}
            />
            <div className={b('body')}>
                <YfmHtmlBlockPreview
                    html={resultHtml}
                    sourceHtml={sourceHtml}
                    config={config}
                    editing={Boolean(selection)}
                    onSelect={setSelection}
                />
                {selection && (
                    <ElementSourceEditor
                        target={selection.target}
                        source={selection.source}
                        onCommit={(nextHtml) =>
                            onChange({[YfmHtmlBlockConsts.NodeAttrs.srcdoc]: nextHtml})
                        }
                        onClose={() => {
                            setSelection(null);
                            blockRef.current?.focus({preventScroll: true});
                        }}
                    />
                )}
            </div>
        </div>
    );
};
