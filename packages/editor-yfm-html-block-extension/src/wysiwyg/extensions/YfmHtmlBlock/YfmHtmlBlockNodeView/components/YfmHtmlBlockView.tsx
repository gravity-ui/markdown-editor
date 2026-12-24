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
import {
    ArrowUturnCwLeft,
    Check,
    Ellipsis as DotsIcon,
    Eye,
    ListOl,
    TrashBin,
    Xmark,
} from '@gravity-ui/icons';
import {
    useAutoSave,
    useBooleanState,
    useElementState,
} from '@gravity-ui/markdown-editor/_/common/react-utils/hooks.js';
import {SharedStateKey} from '@gravity-ui/markdown-editor/_/wysiwyg/extensions/behavior/SharedState/utils.js';
import {useSharedEditingState} from '@gravity-ui/markdown-editor/_/wysiwyg/react-utils/hooks/useSharedEditingState.js';
import {ToolbarButtonView} from '@gravity-ui/markdown-editor/common/toolbar';
import {cn} from '@gravity-ui/markdown-editor/common/utils';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {removeNode} from '@gravity-ui/markdown-editor/wysiwyg/utils';
import {Button, ClipboardButton, Divider, Icon, Label, Popup, useMobile} from '@gravity-ui/uikit';
// TODO: migrate to Menu from '@gravity-ui/uikit'
import {Menu} from '@gravity-ui/uikit/legacy';
import chunk from 'es-toolkit/compat/chunk';
import debounce from 'es-toolkit/compat/debounce';
import isEqual from 'es-toolkit/compat/isEqual';

import {i18n} from '../../../../../i18n';
import type {YfmHtmlBlockOptions} from '../../YfmHtmlBlock';
import {YfmHtmlBlockConsts} from '../../YfmHtmlBlockSpecs/const';
import type {YfmHtmlBlockEntitySharedState} from '../../types';

export const cnYfmHtmlBlockNodeView = cn('yfm-html-block-nodeview');
export const STOP_EVENT_CLASSNAME = 'prosemirror-stop-event';

const b = cnYfmHtmlBlockNodeView;

interface YfmHtmlBlockViewProps {
    html: string;
    onClick: () => void;
    config?: IHTMLIFrameElementConfig;
}

export function generateID() {
    return Math.random().toString(36).substr(2, 8);
}

const DEFAULT_PADDING = 20;
const DEFAULT_DELAY = 100;

const createLinkCLickHandler = (value: Element, document: Document) => (event: Event) => {
    event.preventDefault();
    const targetId = value.getAttribute('href');

    if (targetId) {
        const targetElement = document.querySelector(targetId);
        if (targetElement) {
            targetElement.scrollIntoView({behavior: 'smooth'});
        }
    }
};

const YfmHtmlBlockPreview: React.FC<YfmHtmlBlockViewProps> = ({html, onClick, config}) => {
    const ref = useRef<HTMLIFrameElement>(null);
    const styles = useRef<Record<string, string>>({});
    const classNames = useRef<string[]>([]);
    const resizeConfig = useRef<Record<string, number>>({});

    const [height, setHeight] = useState('100%');

    useEffect(() => {
        setStyles(config?.styles);
        setClassNames(config?.classNames);
    }, [config, ref.current?.contentWindow?.document?.body]);

    const handleLoadIFrame = () => {
        const contentWindow = ref.current?.contentWindow;

        handleResizeIFrame();

        if (contentWindow) {
            const frameDocument = contentWindow.document;
            frameDocument.addEventListener('dblclick', () => {
                onClick();
            });
        }
    };

    const handleResizeIFrame = () => {
        if (ref.current) {
            const contentWindow = ref.current?.contentWindow;
            if (contentWindow) {
                const body = contentWindow.document.body;
                if (body) {
                    const height =
                        body.scrollHeight +
                        (resizeConfig.current?.padding || DEFAULT_PADDING) +
                        'px';

                    setHeight(height);
                }
            }
        }
    };

    const setClassNames = (newClassNames: string[] | undefined) => {
        const body = ref.current?.contentWindow?.document.body;

        if (body && newClassNames) {
            const previousClassNames = classNames.current;

            // remove all classes that were in previousClassNames but are not in classNames
            previousClassNames.forEach((className) => {
                if (!newClassNames.includes(className)) {
                    body.classList.remove(className);
                }
            });

            // add classes that are in classNames
            newClassNames.forEach((className) => {
                if (!body.classList.contains(className)) {
                    body.classList.add(className);
                }
            });

            classNames.current = newClassNames;
        }
    };

    const setStyles = (newStyles: Record<string, string> | undefined) => {
        const body = ref.current?.contentWindow?.document.body;

        if (body && newStyles) {
            const previousStyles = styles.current;

            // remove all styles that are in previousStyles but not in styles
            Object.keys(previousStyles).forEach((property) => {
                if (!Object.prototype.hasOwnProperty.call(newStyles, property)) {
                    body.style.removeProperty(property);
                }
            });

            // sdd or update styles that are in styles
            Object.keys(newStyles).forEach((property) => {
                body.style.setProperty(property, newStyles[property]);
            });

            // update current styles to the new styles
            styles.current = newStyles;
        }
    };

    // finds all relative links (href^="#") and changes their click behavior
    const createAnchorLinkHandlers = (type: 'add' | 'remove') => () => {
        const document = ref.current?.contentWindow!.document;

        if (document) {
            document.querySelectorAll('a[href^="#"]').forEach((value: Element) => {
                const handler = createLinkCLickHandler(value, document);
                if (type === 'add') {
                    value.addEventListener('click', handler);
                } else {
                    value.removeEventListener('click', handler);
                }
            });
        }
    };

    useEffect(() => {
        ref.current?.addEventListener('load', handleLoadIFrame);
        ref.current?.addEventListener('load', createAnchorLinkHandlers('add'));
        return () => {
            ref.current?.removeEventListener('load', handleLoadIFrame);
            ref.current?.removeEventListener('load', createAnchorLinkHandlers('remove'));
        };
    }, [html]);

    useEffect(() => {
        if (ref.current) {
            const resizeObserver = new window.ResizeObserver(
                debounce(handleResizeIFrame, DEFAULT_DELAY),
            );
            resizeObserver.observe(ref.current);
        }
    }, [ref.current?.contentWindow?.document?.body]);

    return (
        <iframe
            style={{
                height,
            }}
            ref={ref}
            title={generateID()}
            frameBorder={0}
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
    const [anchor, setAnchor] = useElementState<HTMLElement>();
    const [toolbarOpen, openToolbar, closeToolbar] = useBooleanState(false);
    const [wrap, , , toggleWrap] = useBooleanState(false);
    const [showNumbers, , , toggleNumbers] = useBooleanState(true);
    const lines = value.split('\n');
    const large = lines.length > MAX_NUMBERED_LINES;
    const numbered = showNumbers && !large;
    const virtualize = wrap && numbered && lines.length > LINES_PER_GROUP;
    const [groups, setGroups] = useElementState<HTMLDivElement>();
    const firstVisible = useFirstVisibleGroup(anchor, groups);

    // A full group is taller than the viewport. Its neighbors cover both edges.
    const getFirstNumber = (index: number) => {
        if (!numbered || (virtualize && Math.abs(index - firstVisible) > 1)) return undefined;
        return 2 + index * LINES_PER_GROUP;
    };

    useEffect(() => {
        inputRef.current?.focus();
    }, [wrap, showNumbers]);

    return (
        <>
            <pre>
                <code ref={setAnchor} className={b('code', [STOP_EVENT_CLASSNAME])}>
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
                    <Divider orientation="vertical" className={b('code-divider')} />
                    <ToolbarButtonView
                        id="html-remove"
                        icon={{data: TrashBin}}
                        title={i18n('remove')}
                        theme="danger"
                        active={false}
                        enabled
                        onClick={onRemove}
                    />
                </div>
            </Popup>
        </>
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
    const [menuOpen, _openMenu, closeMenu, toggleMenuOpen] = useBooleanState(false);
    const [anchorElement, setAnchorElement] = useElementState();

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
                initialText={node.attrs[YfmHtmlBlockConsts.NodeAttrs.srcdoc]}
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
    const body = `<body>${node.attrs[YfmHtmlBlockConsts.NodeAttrs.srcdoc] ?? ''}</body>`;
    const html = `<!DOCTYPE html><html>${head}${body}</html>`;

    const sanitizeFunction = typeof sanitize === 'function' ? sanitize : sanitize?.body;

    const resultHtml = sanitizeFunction ? sanitizeFunction(html) : html;

    return (
        <div className={b('body')} onDoubleClick={setEditing}>
            <Label className={b('label')} icon={<Icon size={16} data={Eye} />}>
                {i18n('preview')}
            </Label>
            <YfmHtmlBlockPreview html={resultHtml} onClick={setEditing} config={config} />

            <div className={b('menu')}>
                <Button
                    onClick={toggleMenuOpen}
                    ref={setAnchorElement}
                    size="s"
                    className={STOP_EVENT_CLASSNAME}
                    aria-label={i18n('actions')}
                >
                    <Icon data={DotsIcon} className={STOP_EVENT_CLASSNAME} />
                </Button>
                <Popup
                    anchorElement={anchorElement}
                    open={menuOpen}
                    onOpenChange={closeMenu}
                    placement="bottom-end"
                >
                    <Menu>
                        <Menu.Item
                            onClick={() => {
                                setEditing();
                                closeMenu();
                            }}
                        >
                            {i18n('edit')}
                        </Menu.Item>
                        <Menu.Item onClick={onRemove}>{i18n('remove')}</Menu.Item>
                    </Menu>
                </Popup>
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
