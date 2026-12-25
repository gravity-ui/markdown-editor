import {
    Fragment,
    memo,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    useSyncExternalStore,
} from 'react';

import {getStyles} from '@diplodoc/html-extension';
import type {IHTMLIFrameElementConfig} from '@diplodoc/html-extension/runtime';
import {ArrowUturnCwLeft, Check, Code, ListOl, TrashBin, Xmark} from '@gravity-ui/icons';
import {
    useAutoSave,
    useBooleanState,
    useElementState,
} from '@gravity-ui/markdown-editor/_/common/react-utils/hooks.js';
import {SharedStateKey} from '@gravity-ui/markdown-editor/_/wysiwyg/extensions/behavior/SharedState/utils.js';
import {useSharedEditingState} from '@gravity-ui/markdown-editor/_/wysiwyg/react-utils/hooks/useSharedEditingState.js';
import {ToolbarButtonView} from '@gravity-ui/markdown-editor/common/toolbar';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import {NodeSelection} from '@gravity-ui/markdown-editor/pm/state';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {removeNode} from '@gravity-ui/markdown-editor/wysiwyg/utils';
import {
    Button,
    ClipboardButton,
    Divider,
    Icon,
    Popup,
    SegmentedRadioGroup,
    useMobile,
} from '@gravity-ui/uikit';
import chunk from 'es-toolkit/compat/chunk';
import isEqual from 'es-toolkit/compat/isEqual';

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
}> = ({mode, onModeChange, onRemove, modeSwitchDisabled}) => (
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
            <Button
                className={b('remove')}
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
    const [height, setHeight] = useState('100%');

    useEffect(() => {
        const body = frameDocument?.body;
        if (!body) return undefined;

        const classes = config?.classNames ?? [];
        const styles = {margin: '0', display: 'flow-root', ...config?.styles};
        body.classList.add(...classes);
        Object.entries(styles).forEach(([name, value]) => body.style.setProperty(name, value));

        const resize = () => {
            setHeight(
                `${Math.ceil(Math.max(body.scrollHeight, body.getBoundingClientRect().height))}px`,
            );
        };
        const observer = new ResizeObserver(resize);
        observer.observe(body);
        body.querySelectorAll('img').forEach((image) => observer.observe(image));
        resize();
        return () => {
            observer.disconnect();
            body.classList.remove(...classes);
            Object.keys(styles).forEach((name) => body.style.removeProperty(name));
        };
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

const MAX_NUMBERED_LINES = 5000;
// Reuse unchanged groups when typing in long blocks.
const LINES_PER_GROUP = 100;

interface CodeLinesProps {
    lines: string[];
    firstNumber?: number;
    wrap: boolean;
}

const CodeLines = memo(function CodeLines({lines, firstNumber, wrap}: CodeLinesProps) {
    if (wrap && firstNumber !== undefined) {
        return (
            <div className={b('wrapped-lines')}>
                {lines.map((line, index) => renderLine(line, firstNumber + index))}
            </div>
        );
    }

    const numbers =
        firstNumber === undefined
            ? undefined
            : lines.map((_, index) => firstNumber + index).join('\n');
    return renderLine(lines.join('\n'), numbers);
}, isEqual);

function renderLine(content: string, label?: string | number) {
    return (
        <Fragment key={label}>
            {label !== undefined && (
                <div className={b('line-number', ['yfm-line-number'])}>{label}</div>
            )}
            <div className={b('line')}>{content + '\n'}</div>
        </Fragment>
    );
}

const CodeEditMode: React.FC<{
    initialText: string;
    onSave: (v: string) => void;
    onCancel: () => void;
    onRemove: () => void;
    options: YfmHtmlBlockOptions;
}> = ({initialText, onSave, onCancel, onRemove, options: {autoSave}}) => {
    const {value, handleChange, handleManualSave, hasUnsavedChanges, isAutoSaveEnabled} =
        useAutoSave({
            // The last newline separates the HTML from the closing marker.
            initialValue: (initialText ?? '').replace(/\n$/, ''),
            onSave: (html) => onSave(html + '\n'),
            onClose: onCancel,
            autoSave,
        });

    const mobile = useMobile();
    const saveAndClose = hasUnsavedChanges ? handleManualSave : onCancel;
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const [anchor, setAnchor] = useElementState<HTMLDivElement>();
    const [scroller, setScroller] = useElementState<HTMLElement>();
    const [toolbarOpen, openToolbar, closeToolbar] = useBooleanState(false);
    const [wrap, , , toggleWrap] = useBooleanState(false);
    const [showNumbers, , , toggleNumbers] = useBooleanState(true);
    const lines = value.split('\n');
    const large = lines.length > MAX_NUMBERED_LINES;
    const numbered = showNumbers && !large;
    const virtualize = wrap && numbered && lines.length > LINES_PER_GROUP;
    const [groups, setGroups] = useElementState<HTMLDivElement>();
    const firstVisible = useFirstVisibleGroup(scroller, groups);

    // A full group is taller than the viewport. Its neighbors cover both edges.
    const getFirstNumber = (index: number) => {
        if (!numbered || (virtualize && Math.abs(index - firstVisible) > 1)) return undefined;
        return 2 + index * LINES_PER_GROUP;
    };

    useEffect(() => {
        inputRef.current?.focus();
    }, [wrap, showNumbers]);

    return (
        <div ref={setAnchor} className={b('block', {editing: true})}>
            <HtmlBlockToolbar
                mode="code"
                onModeChange={(mode) => {
                    if (mode === 'editor') saveAndClose();
                }}
                onRemove={onRemove}
            />
            <pre className={b('pre')}>
                <code ref={setScroller} className={b('code', [STOP_EVENT_CLASSNAME])}>
                    <div className={b('source', {wrap})}>
                        <div
                            className={b('lines')}
                            aria-hidden="true"
                            onMouseDown={(event) => event.preventDefault()}
                        >
                            {renderLine('::: html', numbered ? 1 : undefined)}
                            <div
                                ref={virtualize ? setGroups : undefined}
                                className={b('source-lines')}
                            >
                                {chunk(lines, LINES_PER_GROUP).map((group, i) => (
                                    <CodeLines
                                        key={i}
                                        lines={group}
                                        firstNumber={getFirstNumber(i)}
                                        wrap={wrap}
                                    />
                                ))}
                            </div>
                            {renderLine(':::', numbered ? lines.length + 2 : undefined)}
                        </div>
                        <textarea
                            ref={inputRef}
                            onFocus={openToolbar}
                            onClick={openToolbar}
                            className={b('code-input')}
                            aria-label="HTML"
                            value={value}
                            wrap={wrap ? 'soft' : 'off'}
                            spellCheck={false}
                            autoCapitalize="off"
                            autoCorrect="off"
                            autoComplete="off"
                            onChange={(event) => handleChange(event.target.value)}
                        />
                    </div>
                </code>
            </pre>

            <Popup
                open={toolbarOpen}
                anchorElement={anchor}
                placement={['bottom', 'top']}
                returnFocus={false}
                onOpenChange={closeToolbar}
            >
                <div role="toolbar" aria-label="HTML" className={b('code-toolbar')}>
                    <ToolbarButtonView
                        id="html-wrapping"
                        icon={{data: ArrowUturnCwLeft}}
                        title={i18n('wrapping')}
                        active={wrap}
                        enabled
                        onClick={toggleWrap}
                    />
                    <ToolbarButtonView
                        id="html-line-numbers"
                        icon={{data: ListOl}}
                        title={i18n('lineNumbers')}
                        active={numbered}
                        enabled={!large}
                        onClick={toggleNumbers}
                    />
                    <ClipboardButton text={value} hasTooltip={!mobile} />
                    <Divider orientation="vertical" className={b('code-divider')} />
                    {!isAutoSaveEnabled && (
                        <ToolbarButtonView
                            id="html-save"
                            icon={{data: Check}}
                            title={i18n('save')}
                            active={false}
                            enabled
                            onClick={saveAndClose}
                        />
                    )}
                    <ToolbarButtonView
                        id="html-cancel"
                        icon={{data: Xmark}}
                        title={isAutoSaveEnabled ? i18n('close') : i18n('cancel')}
                        active={false}
                        enabled
                        onClick={isAutoSaveEnabled ? saveAndClose : onCancel}
                    />
                </div>
            </Popup>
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
        view.focus();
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
        <div className={b('block')}>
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
                            const pos = getPos();
                            if (pos === undefined) return;
                            const {tr} = view.state;
                            view.dispatch(tr.setSelection(NodeSelection.create(tr.doc, pos)));
                            view.focus();
                        }}
                    />
                )}
            </div>
        </div>
    );
};

function useFirstVisibleGroup(scroller: HTMLElement | null, groups: HTMLDivElement | null) {
    const subscribe = useCallback(
        (update: () => void) => {
            if (!scroller || !groups) return () => {};
            const observer = new ResizeObserver(update);
            observer.observe(groups);
            scroller.addEventListener('scroll', update);
            return () => {
                observer.disconnect();
                scroller.removeEventListener('scroll', update);
            };
        },
        [scroller, groups],
    );

    const getFirstVisible = () => {
        if (!scroller || !groups) return 0;
        const top = scroller.getBoundingClientRect().top;
        return Array.from(groups.children).findIndex(
            (group) => group.getBoundingClientRect().bottom > top,
        );
    };

    // A scroll jump must update the numbers before the next paint.
    return useSyncExternalStore(subscribe, getFirstVisible, getFirstVisible);
}
