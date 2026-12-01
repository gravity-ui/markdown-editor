import {type ReactNode, useLayoutEffect} from 'react';

import {ThemeProvider} from '@gravity-ui/uikit';
import {createPortal} from 'react-dom';
import {type Root, createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {afterEach, beforeEach, describe, expect, it, onTestFinished, vi} from 'vitest';

import {Logger2} from 'src/logger';
import {VERSION} from 'src/version';

import {StandaloneEditorErrorBoundary} from '../StandaloneEditorErrorBoundary';

describe('StandaloneEditorErrorBoundary', () => {
    let container: HTMLDivElement;
    let outside: HTMLInputElement;
    let root: Root;
    const editor = {getValue: vi.fn(() => 'private **document**')};
    const logger = new Logger2();

    beforeEach(() => {
        container = document.body.appendChild(document.createElement('div'));
        outside = document.body.appendChild(document.createElement('input'));
        root = createRoot(container);
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const onError = (event: ErrorEvent) => event.preventDefault();
        window.addEventListener('error', onError);
        onTestFinished(() => window.removeEventListener('error', onError));
    });

    afterEach(() => {
        act(() => root.unmount());
        outside.remove();
        container.remove();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('should retry a failed export and copy live Markdown', async () => {
        const writeText = mockClipboard();
        const recover = showRecovery();
        editor.getValue.mockImplementationOnce(() => {
            throw new Error('serializer failed');
        });
        await act(async () => recover.click());
        expect(writeText).not.toHaveBeenCalled();
        expect(container.querySelector('[data-qa="g-md-recovery-error"]')).not.toBeNull();

        editor.getValue.mockReturnValueOnce('updated document');
        await act(async () => recover.click());
        expect(writeText).toHaveBeenCalledExactlyOnceWith('updated document');
        expect(container.querySelector('[data-qa="g-md-recovery-error"]')).toBeNull();
    });

    it('should allow one copy at a time and preserve external focus if it fails', async () => {
        const writeText = mockClipboard();
        let rejectCopy!: () => void;
        writeText.mockReturnValueOnce(
            new Promise<void>((_, reject) => {
                rejectCopy = () => reject(new Error('Clipboard denied'));
            }),
        );
        const recover = showRecovery();
        act(() => {
            recover.focus();
            recover.click();
            recover.click();
        });
        expect(writeText).toHaveBeenCalledExactlyOnceWith(editor.getValue());
        outside.focus();
        await act(async () => rejectCopy());
        expect(container.querySelector('textarea')?.value).toBe(editor.getValue());
        expect(document.activeElement).toBe(outside);

        await act(async () => recover.click());
        expect(writeText).toHaveBeenCalledTimes(2);
        expect(container.querySelector('textarea')).toBeNull();
    });

    it('should select Markdown for manual copying when clipboard access fails', async () => {
        mockClipboard().mockRejectedValueOnce(new Error('Clipboard denied'));
        const recover = showRecovery();
        await act(async () => {
            recover.focus();
            recover.click();
        });
        const markup = container.querySelector('textarea');
        expect(markup?.value).toBe(editor.getValue());
        expect(markup?.readOnly).toBe(true);
        expect(document.activeElement).toBe(markup);
        expect(markup?.selectionStart).toBe(0);
        expect(markup?.selectionEnd).toBe(markup?.value.length);
        expect(markup?.getAttribute('aria-label')).toBe('Document text (Markdown)');
        expect(container.querySelector('[data-qa="g-md-recovery-error"]')?.textContent).toContain(
            'Copy the text from the field below',
        );
    });

    it('should show the error details before copying them', async () => {
        const writeText = mockClipboard();
        showRecovery();
        const details = container.querySelector('details');
        expect(details?.open).toBe(false);
        act(() => details?.querySelector('summary')?.click());
        expect(details?.open).toBe(true);
        const diagnostic = details?.querySelector('pre')?.textContent;
        expect(diagnostic).toContain(VERSION);
        expect(diagnostic).toContain('Error: render failed');
        expect(diagnostic).not.toContain(editor.getValue());
        expect(writeText).not.toHaveBeenCalled();
        await act(async () => details?.querySelector('button')?.click());
        expect(writeText).toHaveBeenCalledExactlyOnceWith(diagnostic);
    });

    it.each(['inside', 'portal', 'outside'])(
        'should move focus into recovery only if the failed view owned focus (%s)',
        (focus) => {
            const button = <button>Child</button>;
            render(focus === 'portal' ? createPortal(button, document.body) : button);
            document.querySelector('button')?.focus();
            if (focus === 'outside') outside.focus();
            const recover = showRecovery();
            expect(document.activeElement).toBe(focus === 'outside' ? outside : recover);
        },
    );

    it('should keep focus on an external control focused during cleanup', () => {
        function Child() {
            useLayoutEffect(() => () => outside.focus(), []);
            return <button>Child</button>;
        }
        render(<Child />);
        container.querySelector('button')?.focus();
        showRecovery();
        expect(document.activeElement).toBe(outside);
    });

    function showRecovery() {
        render(<Broken />);
        const button = container.querySelector<HTMLButtonElement>(
            '[data-qa="g-md-recover-markdown"]',
        );
        if (!button) throw new Error('Recovery button is missing');
        return button;
    }

    function render(child: ReactNode) {
        act(() =>
            root.render(
                <ThemeProvider>
                    <StandaloneEditorErrorBoundary
                        editor={editor}
                        logger={logger}
                        qa="recovery"
                        containerProps={{}}
                    >
                        {child}
                    </StandaloneEditorErrorBoundary>
                </ThemeProvider>,
            ),
        );
    }
});

function Broken(): never {
    throw new Error('render failed');
}

function mockClipboard() {
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText}});
    onTestFinished(() => {
        if (original) Object.defineProperty(navigator, 'clipboard', original);
        else Reflect.deleteProperty(navigator, 'clipboard');
    });
    return writeText;
}
