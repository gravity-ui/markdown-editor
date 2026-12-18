import {useCallback, useLayoutEffect, useRef, useState} from 'react';
import type {KeyboardEvent} from 'react';

import {Button} from '@gravity-ui/uikit';

import {i18n} from '../../../../../i18n';
import {STOP_EVENT_CLASSNAME, cnYfmHtmlBlockNodeView as b} from '../const';
import type {ElementSource} from '../sourceEditing';

export const ElementSourceEditor: React.FC<{
    source: ElementSource;
    target: Element;
    onCommit: (html: string) => void;
    onClose: () => void;
}> = ({source, target, onCommit, onClose}) => {
    const panelRef = useRef<HTMLDivElement>(null);
    const [value, setValue] = useState(source.html);
    const dirty = value !== source.html;

    const focusInput = useCallback(
        (input: HTMLTextAreaElement | null) => {
            input?.focus({preventScroll: true});
            input?.setSelectionRange(source.offset, source.offset);
        },
        [source],
    );

    useLayoutEffect(() => {
        const panel = panelRef.current;
        const container = panel?.parentElement;
        if (!panel || !container) return undefined;

        const element = target as HTMLElement;
        const preferredWidth = Math.max(element.getBoundingClientRect().width, 360);
        const originalStyle = element.getAttribute('style');
        const display = element.ownerDocument.defaultView?.getComputedStyle(element).display;
        element.style.setProperty('visibility', 'hidden', 'important');
        if (display === 'inline') element.style.setProperty('display', 'inline-block', 'important');
        element.style.setProperty('box-sizing', 'border-box', 'important');

        const resize = () => {
            const bounds = container.getBoundingClientRect();
            const start = Math.max(0, -bounds.left);
            const end = Math.min(bounds.width, window.innerWidth - bounds.left - 8);
            const width = Math.min(preferredWidth, end - start);
            panel.style.width = `${width}px`;
            element.style.setProperty('width', `${width}px`, 'important');
            element.style.setProperty('height', `${panel.offsetHeight}px`, 'important');
            const {left, top} = element.getBoundingClientRect();
            panel.style.left = `${Math.max(start, Math.min(left, end - width))}px`;
            panel.style.top = `${top}px`;
        };
        const observer = new ResizeObserver(resize);
        observer.observe(panel);
        observer.observe(container);
        window.addEventListener('resize', resize);
        resize();
        return () => {
            window.removeEventListener('resize', resize);
            observer.disconnect();
            if (originalStyle === null) element.removeAttribute('style');
            else element.setAttribute('style', originalStyle);
        };
    }, [target]);

    const commit = () => {
        if (dirty) onCommit(source.replace(value));
        onClose();
    };

    const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            onClose();
        } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            event.stopPropagation();
            commit();
        }
    };

    return (
        <div
            ref={panelRef}
            className={`${b('element-source')} ${STOP_EVENT_CLASSNAME}`}
            role="dialog"
            aria-label={`${i18n('editElement')} <${target.tagName.toLowerCase()}>`}
        >
            <textarea
                ref={focusInput}
                className={b('element-source-input')}
                aria-label="HTML"
                value={value}
                rows={Math.min(12, Math.max(4, value.split('\n').length))}
                spellCheck={false}
                onKeyDown={onKeyDown}
                onChange={(event) => setValue(event.target.value)}
            />
            <div className={b('element-source-actions')}>
                <Button size="l" view="flat" onClick={onClose} onKeyDown={onKeyDown}>
                    {i18n('cancel')}
                </Button>
                <Button
                    size="l"
                    view="action"
                    disabled={!dirty}
                    onClick={commit}
                    onKeyDown={onKeyDown}
                >
                    {i18n('save')}
                </Button>
            </div>
        </div>
    );
};
